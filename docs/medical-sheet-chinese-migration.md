# Medical Sheet Chinese tab migration — staging

Do not rename production tabs before deploying and verifying the compatible Medical GAS in this PR. Current production GAS resolves English tab names directly. Renaming first can break live App and Admin reads/writes.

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

Keep the other nine premium tabs, which already use Chinese names. The two renamed premium sheets retain their original OPCEO lookup keys in the API; no calculation or product mapping changes. Deploy the compatible GAS first, verify reads and authorized Admin writes on English tabs, rename the eleven tabs in place, and repeat read/write verification against Chinese names. Do not create parallel English and Chinese tabs; the resolver deliberately rejects duplicates.

Before removing any old journey rows, back up their original values and compare every content ID with the actual active flow, all Official reads, Admin editing, current deployed app and the PR. In particular `M02-*`, `M04-*`, `M03-*`, `V14-*` and cost qualification fields are consumed by the current journey and must not be deleted merely because their IDs appear old. Finish this reconciliation before applying deletions. Keep schema headers and product data intact.

The current public and private journey orders are M01–M04 and M01/P02–P05 respectively. Old page rows M05–M09, old M01-Q1–Q3 and old M05 choice rows are not reachable in either current flow and may be removed after backup. Preserve the legacy M01–M04 page rows for fallback compatibility pending final migration. The product Plan Hub and its data remain in use and must not be deleted.

The five selected image concepts use built-in app assets. Their corresponding Sheet image_url cells were empty when checked on 2026-12-17; hide the ineffective URL editor for these specific cards while keeping all other Admin domains and write controls intact.
