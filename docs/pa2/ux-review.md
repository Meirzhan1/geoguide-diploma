# GEO-23 · Prototype review

Reviewed [the HTML prototype](../prototype/geoguide-prototype.html) at bf3b09c against section 6.5. In headless Chromium, the test loaded the HTML in memory with external HTTPS assets disabled. It called the prototype's navigation and event handlers and checked the active screen and text. The review covers interaction logic only. Styling, physical touch targets, system permissions and user performance require separate checks.

All 13 registered screen IDs opened their corresponding views. The following paths were checked separately.

| Requirements | Action and observed result | Remaining work |
|---|---|---|
| FR-01–05 | Home → Scan → Place opened the simulated result. With low confidence enabled, Home opened ScanFail. Retry, Search and Chat all had working transitions. Searching for Charyn opened the correct place. | Test camera input and confidence thresholds on Android. |
| FR-06–08 | In Charyn chat, “Opening hours?” returned “Daylight (sample data)” and a Charyn Canyon source label. “Hotel booking?” produced a refusal and “No source found”. | Verify passage IDs and evidence against real records. A place label alone cannot establish accuracy. |
| FR-09–10 | Setting 200 m updated the alert text. The sample notification opened Aisha Bibi. Quiet hours are absent. | Add a quiet-hours control before field tests. Record real arrival times separately. |
| FR-11–12 | Interests led to Home. Home opened Map. The interest handler prevents deselecting the final interest. | Test actual ranking with fixed profiles and opening times. |
| FR-13 | Charyn was saved initially. Toggling it twice removed it from Saved and restored it. | Check persistence after restart on the mobile build. |
| FR-14 | Selecting Russian left Profile, Interests and Arrival alerts in English. | Translate the demo path and repeat TC-14. |
| FR-15 | No report action was found in chat. | Add reporting in the diploma stage and check the stored record. |
| FR-17, NFR-02 | The registered screens contain no dedicated permission flow. Manual search is reachable. | Explain access, simulate denial and verify that manual search and chat still work. |

FR-16 concerns data import and has no tourist screen. The revised specification records the gaps. Existing screenshots still represent the unchanged mock-up. 
