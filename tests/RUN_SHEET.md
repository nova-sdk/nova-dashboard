# NOVA Dashboard — Manual Test Run Sheet

A checklist for testing the user interface.

**Most of this sheet is now automated.** The Playwright suite in this directory covers the
cases below in Python, one test per ID (`test_4_5_...` covers 4.5) — see the "Testing"
section of the root [README.md](../README.md) for how to run it. What remains manual is
listed under "Still manual" below; everything else is worth re-checking by hand only when
a test is changed or the suite is unavailable.

## Disclosure of Generative AI

I have recently been given access to a Claude Code subscription and am testing its ability to close a major blind spot of this codebase: automated user interface testing. I used Sonnet 5 to generate the initial list and have manually reviewed the contents below.

## TODOs

Some items in the below sheet are reasonable things to test but impossible or impractical currently. I've added a TODO flag next to their IDs.

## Still manual

These cannot be covered by the automated suite, which mocks every backend call and never
reaches a real service:

- **1.2, 1.3, 1.5, 5.2, 5.11** — the real OAuth round trip against Galaxy. The suite
  asserts the login/logout URLs the dashboard builds, but does not follow them.
- **4.6, 4.7, 4.12** — what the opened tool actually renders in the new tab.
- **4.9, 6.4** — a tool genuinely launched from inside another tool.
- **7.2, 7.3, 7.8–7.11** — verification against a real Prometheus, rather than mocked
  alert payloads.
- **9.5, 9.6** — that a GitLab issue is really created.
- **4.11 (TODO)** — clipboard contents. The copy button itself is exercised, but reading
  the OS clipboard back is out of scope.

## Changes since this sheet was written

- **Section 8 (System Notification Banner) has been removed.** `NotificationPanel.vue`,
  the `/api/notification/` endpoint and the admin `is_admin` check are all gone; the
  banner is now set from the build-time `VITE_NOTIFICATION_MESSAGE` environment variable
  (commit `e697983`), so there is no admin who can enable one and nothing left to check by
  hand. Because the message is baked in at build time, the automated suite deliberately
  leaves it unset — a banner on every page would sit in the way of other layout
  assertions. Numbering of sections 9-14 is unchanged, since test names map to these IDs.
  11.1 and 11.2 lost their "notification bell if admin" mentions for the same reason.
- **7.5 now lists all seven service groups.** `assets/js/alerts.js` also builds
  "Authentication Services", between Infrastructure and Instrument Data;
  `test_7_5_hover_card_lists_every_service_group` asserts all seven.
- **7.6 cannot pass as written, and is marked `xfail`.** `StatusPanel.vue` renders its
  "View Monitoring Details" button from `alertManager.monitoringUrl`, but `AlertManager`
  never assigns that property and Django exposes `MONITORING_URL` to no endpoint, so the
  button cannot render whatever a deployment configures. The marker is `strict`, so if
  someone wires the URL through, the test fails as `XPASS(strict)` rather than quietly
  passing — the signal to give it a way to set the URL and drop the marker. 7.7 (button
  absent with no URL provided) is the half of the pair that does run.
- **7.10 is fixed.** `StatusPanel.vue` now wraps `AlertManager` in `reactive()`, and
  `test_7_10_nested_counts_update_live` guards the regression.

---

## 1. Login / Logout / Session

| ID | Steps | Expected Result |
|---|---|---|
| 1.1 | Load the dashboard while logged out | Header shows a "Login" button; no Preferences icon, account menu, or Active Tools badge visible |
| 1.2 | Click "Login" from the home page | Redirected to Galaxy/NDIP OAuth login; after success, redirected back to the dashboard home page |
| 1.3 | Click "Login" from a category page | After login, redirected back to the same category page (not home) |
| 1.4 | While logged in, open the account icon menu | Shows "Logged in as {your email}" and a "Logout via {Galaxy alias}" link |
| 1.5 | Click "Logout" | Redirected to Galaxy user page to logout |
| 1.6 | Log in as User A, then in the same browser switch the underlying Galaxy session to User B (e.g. via another tab/logout+login) and return to an open dashboard tab | Dashboard detects the user-ID mismatch and force-reloads rather than continuing to show stale User A state |

## 2. Home Page

| ID | Steps | Expected Result |
|---|---|---|
| 2.1 | Load home page | Grid of category cards shown, one per technique/instrument category (generic-tools category excluded); each shows name + description |
| 2.2 | Click a category card | Navigates to `/{category-key}` (Category page) |

## 3. Category Page

| ID | Steps | Expected Result |
|---|---|---|
| 3.1 | Navigate to a real category (e.g. `/spectroscopy`) | Tool list rendered under "{Category} Tools" heading with launch buttons |
| 3.2 | Visit a category with no tools configured | Shows "Stay tuned, we will be adding technique-specific tools here soon!" instead of an empty list |
| 3.3 | Visit a category that has prototype tools | Separate "Prototype Tools" section shown below the main tool list |
| 3.4 | Navigate to an invalid/garbage category slug, e.g. `/not-a-real-category` | Immediately redirected to the 404 Not Found view |

## 4. Tool Launch / Stop Lifecycle (`ToolListItem`)

| ID | Steps | Expected Result |
|---|---|---|
| 4.1 | View a tool row while logged out | Disabled button reading "Sign in to run apps" |
| 4.2 | View a tool row immediately after login, before first monitor poll completes | Disabled button reading "Checking login status" |
| 4.3 | Click "Start" on a tool with no active job | Button replaced by spinner + status text (submitting/launching) |
| 4.4 | Let a tool launch take >10s without a URL | A "taking longer than usual" warning icon/tooltip appears, mentioning the system status banner and that the compute node may be updating the tool's Docker image |
| 4.5 | Wait for tool to become ready | "Open" button appears (and "Stop" button alongside it) |
| 4.6 | Click "Open" | Tool URL opens in a new tab |
| 4.7 | With "Automatically Open Tools in a New Tab" preference **enabled**, launch a tool | Tool auto-opens in a new tab once ready, without clicking "Open" |
| 4.8 | Click "Stop" on a running/ready tool | Job transitions through stopping state, then row returns to launchable ("Start") state |
| 4.9 | Close a tool using the exit button within the tool and come back to the dashboard | A 5-second auto-dismissing snackbar reads "{tool} finished running." |
| 4.10 (TODO) | Force a tool launch error | Red error banner shows the tool's reported error (stderr snippet, capped ~500 chars) |
| 4.11 | Click the clipboard/copy icon on a tool row | Auto-launch link copied to clipboard; tooltip changes to "Auto-launch link copied!" for ~2 seconds then reverts |
| 4.12 (TODO) | On a tool that has a `documentation` link configured | Documentation icon button visible; click opens the doc link in a new tab |
| 4.13 | On a tool with no documentation link configured | Documentation icon button is not rendered |

## 5. Auto-Launch Deep Links (`/launch/:tool`)

| ID | Steps | Expected Result |
|---|---|---|
| 5.1 | Visit `/launch/{tool}` while logged out | Message "You must log in before your tool can be launched." plus a Login button (no header Login button shown on this route) |
| 5.2 | Log in from that Login button | Redirected back to the same `/launch/{tool}` URL after auth, and launch proceeds |
| 5.3 | Visit `/launch/{tool}` while logged in, tool has no existing running job, no query params | Job monitor checks for an existing job; none found, so a new job launches automatically (only once — verify no duplicate launch) |
| 5.4 | Visit `/launch/{tool}` while a job for that tool is already running, no query params | Existing running job is detected and reused rather than launching a duplicate |
| 5.5 | Visit `/launch/{tool}?param=value` (a datafile-triggered/parameterized tool) | A **new** job/history entry launches immediately, even if another instance of the tool is already running |
| 5.6 | While waiting for the launch to complete on `/launch/:tool` | `ToolStatus` progress spinner + status text shown |
| 5.7 (TODO) | Force a launch error on the `/launch/:tool` route | Static error banner shown, either job-specific error or generic "please use 'Report Issue'" message |
| 5.8 | Let the tool become ready via `/launch/:tool` | Browser is hard-redirected (`location.replace`) to the tool URL |
| 5.9 | **Regression:** After the hard redirect in 5.8, click the browser Back button | Should **not** return to the `/launch/:tool` URL (history entry was replaced, not pushed) |
| 5.10 | Visit `/launch/{unknown-tool-id}` (an ID that doesn't match any known tool) | Redirected to 404 Not Found |
| 5.11 | Copy an auto-launch link from a tool row (test 4.13) and open it in a new private/incognito window | Correct login flow → launch flow occurs end-to-end |

## 6. Active Tools Panel & Externally-Launched Tools

| ID | Steps | Expected Result |
|---|---|---|
| 6.1 | With at least one running tool, check the header "Active Tools" icon | Badge shows the running-tool count |
| 6.2 | With zero running tools | Active Tools icon/badge is not shown |
| 6.3 | Click the Active Tools icon | Menu lists each running/launched tool using the same row layout as the category tool list |
| 6.4 | Start a tool from inside another running tool (i.e. externally, not via the dashboard UI), then check Active Tools panel | The externally-launched job appears, labeled "Launched outside of dashboard."; Open and Stop buttons both work on it |
| 6.5 | Launch a datafile-triggered tool with parameters (see 5.5), then check Active Tools panel | Row subtitle shows "Autolaunched with parameters: {key: value, ...}" |

## 7. System Status Banner (Compute / Instrument Mount Alerts)

| ID | Steps | Expected Result |
|---|---|---|
| 7.1 | Load any page under normal conditions (no active alerts) | Green/success banner: "All {Galaxy alias} systems are operating normally." |
| 7.2 | Induce/simulate a `warning`-severity alert on one Prometheus service | Banner turns orange/warning: "Some {Galaxy alias} systems are experiencing degraded performance. Hover for details." |
| 7.3 | Induce/simulate a `critical`-severity alert | Banner turns red/error: "Some {Galaxy alias} systems are experiencing outages. Hover for details." |
| 7.4 | Make the monitoring endpoint itself unreachable | Banner is hidden entirely (grey/"unavailable" state suppresses the banner, per code) — confirm no banner is shown and no console errors break the page |
| 7.5 | Hover over the status banner | Card opens showing "{Galaxy alias} System Status" title, a `ServiceStatus` list for all seven groups: Infrastructure, Authentication Services, Instrument Data, ONCat, Compute Resources, Live Data, Documentation |
| 7.6 (blocked) | With `MONITORING_URL` configured, hover the banner | "View Monitoring Details" button is present and links out correctly. **Cannot pass today** — see "Changes since this sheet was written"; automated as a strict `xfail`. |
| 7.7 | With `MONITORING_URL` not configured, hover the banner | "View Monitoring Details" button is absent |
| 7.8 | Expand "Compute Resources" group in the hover card | Shows per-compute-node breakdown with a count like "(3 of 4 up)" |
| 7.9 | Expand "Instrument Data" group | Shows per-compute-node breakdown of instrument mount status (e.g. HFIR-CG1D, SNS-CORELLI, SNS-VULCAN, etc.) with an "(N of M up)" count |
| 7.10 | **Regression:** With the hover card open, wait through a 5s poll cycle while an alert's status changes (e.g. a node flips from down to up) | Per-node/sub-list counts and icons update live without needing to close/reopen the card *(previously reported reactivity bug — verify carefully, tracked in branch `66-system-status-sublists-aren-t-fully-reactive`)* |
| 7.11 | Trigger a slow tool launch (>10s, see 4.4) while a status alert is firing | Warning tooltip on the tool row explicitly references checking the status banner |

## 9. Report Issue Form

| ID | Steps | Expected Result |
|---|---|---|
| 9.1 | Open "Report Issue" while logged out | Static message shown: email us at {support email}; no form fields |
| 9.2 | Open "Report Issue" while logged in | Form shown: Email (pre-filled, disabled), Topic (autocomplete), Description (textarea, 500-char counter) |
| 9.3 | Leave Topic or Description empty | Submit button remains disabled |
| 9.4 | Open the Topic dropdown | Options include every real category/tool name plus a "General Issues" subheader group with "Login Issue", "Problem Starting Tools", "Other" |
| 9.5 | Fill all fields validly and Submit | Submit button shows a progress spinner during submission (~1s+ delay) |
| 9.6 | Successful submission (200 response) | Success message: "Issue was opened successfully... you may view your opened issue at {issueUrl}" with a working link; form resets |
| 9.7 | Simulate a failed submission (non-200 response) | Generic failure message: "Something went wrong while submitting your issue. Please try again."; form resets to defaults |
| 9.8 | Type a description longer than 500 characters | Input is capped / counter reflects limit |

## 10. Preferences Panel

| ID | Steps | Expected Result |
|---|---|---|
| 10.1 | Open Preferences while logged in | Single switch: "Automatically Open Tools in a New Tab After Launch", with a caption about allowing popups |
| 10.2 | Toggle the switch on, then reload the page | Setting persists (stored in `localStorage`, key `autoopen`) |
| 10.3 | Confirm the Preferences icon is not visible when logged out | Icon absent from header |

## 11. Header / Menus — Desktop vs Mobile

| ID | Steps | Expected Result |
|---|---|---|
| 11.1 | View header at a wide viewport (`mdAndUp`) | Full desktop app bar shown with individual icons (logo, Galaxy link, Citation, Active Tools, Report Issue, Help, Login/Preferences/Account) |
| 11.2 | Resize/view at a narrow (mobile) viewport | Collapses into a single hamburger menu with the same items grouped and divided |
| 11.3 | Click the logo | Navigates to Home from any page |
| 11.4 | Click the Galaxy/NDIP icon link | Opens the external Galaxy instance in a new tab; tooltip shows the Galaxy alias |
| 11.5 | Open "Citing {Galaxy}/{NOVA}" panel | Static citation text and DOI links shown |
| 11.6 | Open Help panel | Shows dashboard version + changelog link, NOVA description, doc/tutorial/admin-guide links, acknowledgement statement |

## 12. Generic Tools Drawer

| ID | Steps | Expected Result |
|---|---|---|
| 12.1 | When `generic-tools` category (or prototype tools) has entries | Floating "Tools" FAB is visible on all pages |
| 12.2 | When no generic/prototype tools exist | FAB is not rendered |
| 12.3 | Click the FAB | Right-side drawer opens with "General Tools" and "Prototype Tools" sections, using the same tool-row behavior as Category page (Start/Open/Stop, copy link, docs) |

## 13. 404 / Not Found

| ID | Steps | Expected Result |
|---|---|---|
| 13.1 | Visit an arbitrary unmatched path, e.g. `/this/does/not/exist` | NotFoundView shown: "The content you requested could not be found." + Home button |

## 14. Cross-Cutting Concerns

| ID | Steps | Expected Result |
|---|---|---|
| 14.1 (TODO) | Simulate a Galaxy 500/502 error during any `api/galaxy/*` call | User-facing error banner or graceful degradation — no blank/broken page, no unhandled console exceptions |
| 14.2 (TODO) | Simulate a non-JSON (e.g. raw HTML/500) response from an API endpoint | Frontend handles the malformed response without crashing (e.g. Report Issue's 400 response has no JSON body — verify graceful failure per 9.7) |
| 14.3 | Resize the browser window across the `mdAndUp` breakpoint while a menu is open | No layout breakage or duplicated controls |
| 14.4 | Full keyboard-only navigation through header controls and a tool row's action buttons | All interactive controls are reachable and operable via keyboard (Tab/Enter/Space) |

## 15. Site Tour

| ID | Steps | Expected Result |
|---|---|---|
| 15.1 | Load the home page for the first time (clear `tour_seen` from `localStorage`) | Tour starts by itself; after closing it and reloading, it does not start again |
| 15.2 | Load a category page or `/launch/{tool}` for the first time | Tour does not start |
| 15.3 | Step through the whole tour while logged in | Every step highlights the element it describes, including a tool's auto-launch link and the general tools drawer; ends on the home page with the drawer closed |
| 15.4 | Step through the whole tour while logged out | Sign In step is shown in place of Preferences |
| 15.5 | Step backwards from the general tools step | Returns to the category page and highlights the auto-launch link again |
| 15.6 | Close the tour while the general tools drawer is open | Drawer closes and the page is usable |
| 15.7 | Click "Take a Tour" in the Help panel from a category page | Panel closes and the tour starts from the home page |
| 15.8 | Click "Take a Tour" at a narrow (mobile) viewport | Menus close; the tour ends on the hamburger menu instead of the individual header buttons |
| 15.9 | Open the Help panel on `/launch/{tool}` | "Take a Tour" is not offered, since leaving the page would interrupt the launch |
| 15.10 | Run the tour with no general tools configured | General tools steps are skipped |
| 15.11 | Press the browser Back button during the tour | Tour closes |
