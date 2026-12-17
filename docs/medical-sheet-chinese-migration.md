# Medical Sheet Chinese tab migration — completed

On 2026-12-17 the existing Medical deployment was updated to V23 and the production tabs were renamed in place. The existing deployment URL and original API lookup keys were retained. The live read returned 34 journey records and all 11 premium tables.

The PR source `gas/MedicalProductionFinal.gs` adds aliases while preserving existing API names, dataset identifiers and authorization. Confirm the actual deployed Apps Script project has the same complete source and deployment configuration before copying or replacing code. Do not overwrite a production project with an unverified repository snapshot.

| Existing tab | Chinese tab |
| --- | --- |
| Config | 基本設定 |
| Pages | 流程頁面 |
| Options | 選項設定 |
| Plans | 醫療計劃 |
| Claim_Rules | 索償規則 |
| Claim_Cases | 索償例子 |
| Premium_Settings | 保費設定 |
| Plan_Comparison | 計劃比較 |
| Journey_Content | 醫療情境旅程 |
| OPCEO16000自付額 | 其他方案16000自付額 |
| OPCEO25000自付額 | 其他方案25000自付額 |

Keep the other nine premium tabs, which already use Chinese names. The two renamed premium sheets retain their original OPCEO lookup keys in the API; no calculation or product mapping changes. The eleven tabs were renamed in place after the compatible deployment. A live AVA Studio → Medical Admin test changed the R01 subtitle and confirmed the Sheet cell changed. The original text was restored and verified in the Sheet and after an Official refresh. The restore request timed out in the UI despite the Sheet write; the App now performs a bounded read-only verification on ambiguous timeouts without resubmitting the write. Do not create parallel English and Chinese tabs; the resolver deliberately rejects duplicates.

Before removing any old journey rows, back up their original values and compare every content ID with the actual active flow, all Official reads, Admin editing, current deployed app and the PR. In particular `M02-*`, `M04-*`, `M03-*`, `V14-*` and cost qualification fields are consumed by the current journey and must not be deleted merely because their IDs appear old. Finish this reconciliation before applying deletions. Keep schema headers and product data intact.

The production workbook was backed up and reconciled on 2026-12-17: removed legacy M01–M09 page rows (current titles are in the V14 page rows), M01-Q1–Q3 and old M05 choices. Retained all currently used M02/M04 cards and M03 cost records. Removed inactive R04, R06 and R10 from Pages; R09 is retained because the Plan Hub uses it. Live GAS returned 34 journey rows, active page IDs and all 11 premium tables after cleanup. The product Plan Hub and its data remain in use and must not be deleted.

The five selected image concepts use built-in app assets. Their corresponding Sheet image_url cells were empty when checked on 2026-12-17; hide the ineffective URL editor for these specific cards while keeping all other Admin domains and write controls intact.
