"""Transport/cache/UI regression; optional captured live JSON is labelled separately."""
import copy
import json
import os
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
from playwright.sync_api import sync_playwright
spec=spec_from_file_location('hub',Path(__file__).with_name('guided-plan-hub-browser.py'))
hub=module_from_spec(spec);spec.loader.exec_module(hub)
ROOT=Path(__file__).resolve().parents[1]
CHECKS=0

def check(value,label):
    global CHECKS
    assert value,label
    CHECKS+=1
    print('PASS',label,flush=True)

def run():
    server=ThreadingHTTPServer(('127.0.0.1',0),hub.fixture.QuietHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
        errors=[]
        def case(cached,remote,offline=False):
            context=browser.new_context(viewport={'width':1180,'height':820},service_workers='block')
            seed="localStorage.setItem('ava.medical.user.overrides.v1',JSON.stringify({R07:{title:'Synthetic local title'}}));"
            if cached is not None:seed+="localStorage.setItem('ava.medical.official.v1',"+json.dumps(json.dumps(cached,ensure_ascii=False))+');'
            context.add_init_script(seed)
            page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            page.route('https://ivancww.github.io/avaplatform/design-system/*.css',lambda r:r.fulfill(path=str(hub.MOTHER/'design-system'/r.request.url.split('/')[-1]),content_type='text/css'))
            requests=[]
            def route(r):
                requests.append(r.request.url)
                if offline:r.abort();return
                data={k:remote[k] for k in ['version','revision'] if k in remote} if 'checkVersion' in r.request.url else remote
                r.fulfill(status=200,content_type='application/json',body=json.dumps({'status':'success',**data}))
            page.route('**/exec**',route)
            page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='networkidle')
            hub.at(page,'R07')
            return context,page,requests
        base=copy.deepcopy(hub.OFFICIAL)
        context,page,requests=case(base,base)
        check(len(requests)==1 and page.locator('.plan-feature').count()==3,'Unchanged Official revision reuses comparison cache and keeps three cards')
        context.close()
        for key in ['planComparison','plan_comparison']:
            remote=copy.deepcopy(base);remote['version']='synthetic-refresh';remote['revision']='synthetic-r2'
            rows=remote.pop('planComparison');rows[0]['main_value']='Synthetic updated Elite'
            remote[key]=rows
            if key=='plan_comparison':remote['planComparison']=[]
            context,page,requests=case(base,remote)
            check(len(requests)==2 and page.evaluate('state.official.version')=='synthetic-refresh',key+' version change refreshes Official cache')
            check('Synthetic updated Elite' in page.locator('.product-comparison').inner_text(),key+' fresh data appears in the Elite comparison column')
            check(page.locator('#pageCard h2').inner_text()=='Synthetic local title',key+' refresh preserves User text override')
            check(page.locator('.comparison-data-status').count()==0,key+' valid data is not labelled as missing')
            page.locator('[data-condition-key="preapproval"]').uncheck()
            check('fixture WISE general-room' in page.locator('.product-comparison').inner_text(),key+' Wise condition mapping uses general-room data')
            context.close()
        for kind in ['empty','missing','offline','invalid']:
            remote=copy.deepcopy(base);remote['revision']='synthetic-'+kind
            if kind=='empty':remote['planComparison']=[]
            if kind=='missing':del remote['planComparison']
            if kind=='invalid':remote={'version':'invalid','revision':'invalid'}
            context,page,requests=case(base,remote,kind=='offline')
            message=page.locator('.comparison-data-status').inner_text()
            if kind=='empty':check('暫未提供' in message and '未能連線' not in message,'Explicit empty data differs from connection failure')
            if kind=='missing':check('尚未載入' in message and '暫未提供' not in message,'Missing payload field is not presented as an empty Sheet')
            if kind in ['offline','invalid']:
                check(('未能連線' if kind=='offline' else '資料格式有誤') in message and '本機已儲存' in message,kind+' failure visibly identifies its cause and retained local data')
                check('fixture ELITE value' in page.locator('.product-comparison').inner_text(),kind+' retains cached comparison values')
                check(page.evaluate('JSON.parse(localStorage.getItem(CACHE_KEY)).revision')==base['revision'],kind+' failure cannot overwrite the last valid cache')
            check(page.locator('.plan-feature').count()==3,kind+' data state preserves the existing cards')
            if kind in ['missing','offline']:hub.screenshot(page,'plan-comparison-'+kind+'-synthetic')
            context.close()
        live_path=os.environ.get('MEDICAL_LIVE_OFFICIAL_PATH')
        if live_path:
            payload=json.loads(Path(live_path).read_text())
            context,page,requests=case(None,payload)
            rows=page.evaluate('officialComparisonRows()')
            check(bool(rows),'Captured live deployed response contains Plan Comparison')
            check(page.locator('.plan-feature').count()==3,'Captured live payload renders existing three parallel cards')
            for qualified,nonnetwork in [(True,False),(False,False),(True,True),(False,True)]:
                page.evaluate('''({qualified,nonnetwork})=>{state.wiseConditions={hospital:qualified,networkDoctor:true,preapproval:true};state.flexiNonNetwork=nonnetwork;renderPage()}''',{'qualified':qualified,'nonnetwork':nonnetwork})
                expected_state={'ELITE':'DEFAULT','WISE':'WISE_SEMI_PRIVATE' if qualified else 'WISE_GENERAL_ROOM','FLEXI':'FLEXI_NON_NETWORK' if nonnetwork else 'DEFAULT'}
                applicable=[r for r in rows if (r.get('enabled') is True or str(r.get('enabled','TRUE')).upper()=='TRUE') and (str(r.get('main_value','')).strip() or str(r.get('sub_value','')).strip()) and str(r.get('condition_state','')).strip().upper()==expected_state.get(str(r.get('plan_id','')).strip().upper())]
                for row in applicable:
                    item=page.locator('.comparison-row').filter(has=page.get_by_text(row['item_name'],exact=True))
                    plan=str(row['plan_id']).strip().upper()
                    check(item.locator(f'[data-plan-column="{plan}"] strong').inner_text()==str(row.get('main_value','')),'Captured live '+plan+' cell maps '+row['item_key']+'/'+row['condition_state'])
                check(page.evaluate('document.documentElement.scrollWidth<=innerWidth'),'Captured live comparison has no horizontal overflow')
            hub.screenshot(page,'captured-live-plan-comparison')
            print('CAPTURED_LIVE_ROWS',len(rows),flush=True)
            context.close()
            journey_rows={row['content_id']:row for row in payload.get('journeyContent',[]) if row.get('content_id')}
            for device in ['first-device','second-device']:
                context,page,requests=case(None,payload)
                page.evaluate("startJourney('emotional')")
                check(page.locator('#pageCard h2').inner_text()==journey_rows['V14-M01']['title'],device+' uses the live shared journey title')
                page.locator('[data-medical-branch=public]').click()
                check(page.locator('#pageCard h2').inner_text()==journey_rows['V14-M02']['title'],device+' uses the live public page title')
                page.locator('#nextBtn').click()
                check(journey_rows['V14-M03-cancer-targeted']['price_label'] in page.locator('.medical-cost-cards').text_content(),device+' uses the live targeted-treatment price')
                page.evaluate('renderHome()')
                page.locator('[data-journey=emotional]').click()
                page.locator('[data-medical-branch=private]').click()
                expected_doctor=journey_rows['V14-P02-doctor']['title']
                if expected_doctor == '希望選擇合適醫生': expected_doctor='可以選擇口碑好的醫生'
                check(expected_doctor in page.locator('[data-private-choice=doctor]').inner_text(),device+' uses live private content with approved legacy wording')
                context.close()
            context,page,requests=case(None,payload)
            row_index=page.evaluate("MedicalOfficialSync.rows(state.official,'journeyContent').findIndex(row=>row.content_id==='V14-P02-doctor')")
            check(row_index>=0,'Live snapshot has the private doctor card for the Admin replay')
            page.evaluate("""() => {
              window.__realAdminAuth=window.MedicalAdminAuth;
              window.MedicalAdminAuth={hasSession:()=>true,authorizedRequest:async request=>{
                window.__syntheticAdminRequest=structuredClone(request);
                const next=structuredClone(state.official), rows=next.adminDatasets?.journeyContent ?? next.journeyContent;
                Object.assign(rows.find(row=>row.content_id===request.body.recordId),request.body.changes);
                next.journeyContent=structuredClone(rows);next.revision='b'.repeat(64);
                return {success:true,dataset:request.body.dataset,recordId:request.body.recordId,revision:next.revision,data:next};
              }};
              const panel=document.createElement('div');panel.id='synthetic-admin-replay';document.body.appendChild(panel);
              window.__syntheticAdmin=MedicalOfficialSync.mount({state,panel,onOfficialChanged:()=>{}});
              window.__syntheticAdmin.select('journeyContent');
            }""")
            panel=page.locator('#synthetic-admin-replay')
            panel.locator('[data-record-select=journeyContent]').select_option(str(row_index))
            article=panel.locator('[data-sync-domain=journeyContent] article:not([hidden])')
            article.locator('[data-field=title]').fill('Synthetic published doctor choice')
            article.locator('[data-save-record]').click()
            page.wait_for_function("/已儲存並同步|儲存失敗|權限錯誤/.test(document.querySelector('#synthetic-admin-replay [data-sync-message]').textContent)")
            message=panel.locator('[data-sync-message]').inner_text()
            check('已儲存並同步' in message,'Synthetic Admin edit was confirmed: '+message)
            check(page.evaluate("window.__syntheticAdminRequest.body.recordId")=='V14-P02-doctor','Admin submits the selected Official record')
            page.evaluate("startJourney('emotional')")
            page.locator('[data-medical-branch=private]').click()
            check('Synthetic published doctor choice' in page.locator('[data-private-choice=doctor]').inner_text(),'Confirmed synthetic Admin readback updates the customer card')
            page.evaluate("window.MedicalAdminAuth=window.__realAdminAuth;document.querySelector('#synthetic-admin-replay').remove()")
            context.close()
        else:print('LIVE UI replay NOT TESTED: no captured live payload supplied',flush=True)
        check(not errors,'No browser JavaScript errors')
        print(f'{CHECKS} Plan Comparison browser checks PASS',flush=True)
        browser.close()
    server.shutdown()
if __name__=='__main__':run()
