# AVA Medical Journey_Content — deployment handoff

The complete proposed source is `gas/MedicalProductionFinal.gs` in this PR. It is the entire single-file Medical GAS source, not a fragment. Do not copy it until PR implementation is complete and the Product Owner authorizes deployment.

## Existing project and baseline checked

- Bound Apps Script project: https://script.google.com/u/0/home/projects/1yDNKTRFQ2eNclWYlqsp7kBN-hPr8q2zA7IVE-AAx6U39pRaRwEIsgwCi/edit
- Existing active deployment: version 21, deployment ID `AKfycbzOOtrQy-LfaMlTuLhJJD0ibfSuns4mkF4rWhn6BBTekb09O_UG9-aYH-JGMDZ1lekejw`.
- Existing endpoint: https://script.google.com/macros/s/AKfycbzOOtrQy-LfaMlTuLhJJD0ibfSuns4mkF4rWhn6BBTekb09O_UG9-aYH-JGMDZ1lekejw/exec
- The project has one source file, `MedicalProductionFinal.gs`. The editor's current source and deployed version 21 were read from the project and SHA-256 matched the PR base version after removing its final newline: `3dae272f64c48670684b545ee399600ce2da13d68d7010fcde8be3b5e0413957`.
- Existing workbook: https://docs.google.com/spreadsheets/d/1G6JirabWJPrTtsdPuzzfyo-D-EPIbbdCM3HvFUW7ZCw/edit . The existing `Journey_Content` tab contains 28 records and the `route_target` header; M09 currently uses `home`. Supported completion routes are `home`, `ready`, and `notready`; blank or unsupported values safely use `home`. Existing records and earlier cached data need no destructive migration. Do not create another spreadsheet or rerun initialization on it.
- This confirms source equality at the time checked, not functional equivalence of the proposed update. Changes after that check must be rechecked before replacing source.

## After Product Owner approval

1. Open the existing project above. Confirm the editor still has the same single `MedicalProductionFinal.gs` source and that the deployment ID above is still active. If either changed, stop and compare the latest source rather than overwriting it.
2. Open `gas/MedicalProductionFinal.gs` from the final reviewed PR HEAD. Copy its entire contents and replace the contents of the existing `MedicalProductionFinal.gs` file in the same project. Do not create another Apps Script project or duplicate `doGet` / `doPost` handlers.
3. Save the project. Preserve Script Properties, services, spreadsheet binding, execution identity and access settings.
4. Open **Deploy → Manage deployments**, select the active deployment matching the ID above, click **Edit**, choose **New version**, and enter a description such as `Medical Journey_Content`. Keep execution as the existing owner and access as currently configured; do not change sharing or credentials.
5. Deploy the new version on that same deployment. Confirm that the web-app URL remains the existing `/exec` endpoint above; do not create a new endpoint.
6. Read the endpoint using its standard GET and confirm existing `pages`, `options`, plans, claim data and premium tables remain present and that `journeyContent` includes the 28 existing records. Confirm `?action=getDataset&dataset=journeyContent` also returns those records.
7. Through the existing AVA Studio Admin entry, test an authorized change to a non-critical journey content value and read it back; restore the original value and verify the frontend refreshes. The Product Owner performs live Admin testing. Verify the app offline using a previously cached official dataset.

Never paste credential, launch ticket, session proof, or Script Property values into the source or deployment description. This handoff does not itself authorize deployment.
