# Thazhathol Family — launch package

**Design:** the previously approved V4 green header, light-blue hero/mission and beige family tree, with the original emblem. A dedicated English/Malayalam switch changes all site labels. Homepage caption: Eleven Generations. Seven Branches. One Family. History in the Making. Mission: The World's Largest Family Union (a goal, not a claimed world record).

**Google Sheet:** https://docs.google.com/spreadsheets/d/1y8UtbBMYtoCNjv7OVVQAohr3cB8uL4BZQjxLdmElmVw/edit
* 165 draft person records, 9 existing + 156 migrated; 29 children of the original seven branches and 127 descendants including three grouped entries split into separate records. Spouses are in spouse fields, not counted again as persons. Some people may occur in multiple branches because of marriage/relationships; the count is records, not unique verified people.
* All 165 are Pending / No (publication consent), with original source and verification notes. Do not assume the 11 generations or estimated membership are fully documented by this chart.
* Review columns C–H and M, correct the spellings and relationships, then set J = Approved and K = Yes ONLY when you have permission to publish all listed names including spouses. The site reads current approved & consented records from the Sheet; pending names and private contact data never appear publicly.
* Keep the Sheet private. Never share it publicly or publish it to the web. Grant edit access only to trusted committee administrators.

## 1. Preview in VS Code
1. Extract the entire ZIP into a folder. Open that folder in VS Code.
2. Directly open `website/index.html` in your browser. To preview with a local web server instead, install Node.js 20+, open VS Code Terminal and run `npm start`. Open http://localhost:8080. No npm install or third-party dependencies are required.
3. Preview includes all pages and language switch. Live data/forms will not work unless the backend is deployed; the preview never pretends to save submissions. 

## 2. Deploy the full website — recommended easiest route (Google Apps Script)
You can skip step 3 entirely if you are happy with a Google-hosted public website link.
1. From your existing Google Sheet, choose Extensions > Apps Script. You must be signed in as an account allowed to edit the Sheet.
2. In the bound project, replace the content of Code.gs with the supplied `apps-script/Code.gs` (preserve a backup of any old script first). Add an HTML file named **Index** (the editor labels it Index.html). Paste all of `apps-script/Index.html` into it. Save.
3. In the Apps Script editor, run the function `checkSetup_` (or reload the spreadsheet, then Thazhathol Admin > Check setup). Follow the Google authorization prompts yourself. The required tabs/columns should match; the message should say 165 records (unless they have been edited since delivery).
4. In Apps Script choose Deploy > New deployment > select Web app. Execute as **Me** (the owner/authorized deploying account). Set access to **Anyone** if you want all family members to open the website without Google login and your account allows that choice. Then Deploy and complete authorization. Do NOT make the spreadsheet itself public.
5. Copy the HTTPS Web app URL ending in `/exec`. This is your live website link. Open it in an incognito browser to check that only approved records are shown. Do not share the editor URL or a /dev test URL with the public.
6. Reload the Sheet to see the Thazhathol Admin menu. When changing Apps Script later, use Deploy > Manage deployments > edit deployment > New version > Deploy, retaining the same live URL where possible.

Official Google instructions:
https://developers.google.com/apps-script/guides/web
https://developers.google.com/apps-script/guides/html
https://developers.google.com/apps-script/guides/bound

## 3a. Host on Cloudflare Workers (own domain, full working site)
The repo includes `wrangler.jsonc` and `worker/index.js`: the Worker serves `website/` and handles POST /api via `functions/api.js` (replaces server.mjs; the secret stays on Cloudflare).
1. Cloudflare dashboard > Workers & Pages > Create > Import a repository > choose this GitHub repo. Build command empty; deploy command `npx wrangler deploy`. Every push to main redeploys.
2. Until step 3 the site runs in preview mode (design only; forms say Preview only).
3. After Apps Script is deployed (section 2) with `PROXY_SECRET` in its Script properties: Worker > Settings > Variables and Secrets > add **APPS_SCRIPT_URL** and **PROXY_SECRET**, both as type **Secret**. Deploy.
4. Worker > Settings > Domains & Routes > Add > Custom domain > enter your domain (DNS on Cloudflare: HTTPS automatic).
5. Optional: Security > WAF > rate-limiting rule on path /api.
(Cloudflare Pages also works: build output directory `website`; functions/api.js is used automatically.)

## 3. Optional — your own domain and a Node.js host
A static-only host (e.g. GitHub Pages) does not supply the secure backend proxy; use the Google-hosted URL above or a Node.js service. A local preview does not make the website live on the internet.

1. Deploy Apps Script first (step 2).
2. Open Apps Script Project Settings > Script properties > Add script property. Name it `PROXY_SECRET`; value should be a unique random secret at least 32 characters. For example on a private local terminal, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Do not send this secret to anyone, put it in browser JavaScript, or commit it to GitHub.
3. In VS Code copy `.env.example` to `.env`. Fill in your deployed Apps Script /exec URL as `APPS_SCRIPT_URL` and the identical secret as `PROXY_SECRET`. Run `npm start`, then open http://localhost:8080.
4. Deploy the source to a Node.js 20+ host using `npm start` as your start command. Set both secret environment variables in the hosting provider's private settings (not the source). Connect your domain using the host's DNS/HTTPS instructions. Do not expose the Apps Script URL/secret in frontend code, and never put your private CSV or PDF in a public repository.
5. Test the deployed website in incognito mode with a real device. Confirm a registration appears in the Sheet, not just a success message.

## 4. Committee workflow (in the Google Sheet)
### Existing family tree
- Open **Master Family Tree**. Use the yellow verification notes, original PDF and branch representatives to correct records. Column A = person ID. Column E = parent ID. Column F = optional confirmed spouse record ID. Columns G/H = spouse names. Column J = review Status. Column K = publication consent.
- Do not delete IDs that other records refer to. For now branch roots and parent/child links identify one recorded ancestral line, not both parents.
- Set Status to Approved only after review; set publication consent to Yes only after permission. Public view shows only both conditions, so it is expected to be empty at the start. Founding couple and seven branch labels remain visible as historical outline. The number of published records is NOT a count of total living members.
- Duplicate possible identities are retained as source entries until verified; do not merge based on names alone.

### Registrations
1. New website registrations enter **Registrations** as Pending. Contact the applicant using private details if needed.
2. Set Status (L) to Approved or Rejected, select a cell in that row, choose **Thazhathol Admin > Process selected registration**, confirm. Approved creates an Active member in **Approved Members** and sends their member ID to the registered email (or gives you the ID if email fails). Rejection is logged.
3. A member signs in on the website using Member ID + registered email and a one-time code. Session lasts up to 30 minutes; codes expire within 10 minutes and attempts are limited. To revoke access set their Approved Members Status to Suspended. Mail/Apps Script quotas apply.

### Update requests
1. Approved members only can submit Add/Correction requests with genealogy names in both languages, parent/spouse IDs if known, evidence and private review consent. To request corrections where ID is not visible, ask a branch representative for it.
2. Open **Family Tree Updates**. Check all submitted details and permission, edit the requested fields if necessary, set Status (O) to Approved or Rejected. Set publication consent (N) Yes ONLY after permission to publish all named persons has been confirmed. Corrections replace the complete record; check blank values carefully.
3. Select a cell in the row and choose **Thazhathol Admin > Process selected tree update**, confirm. An accepted request writes to Master Family Tree; rejected requests do not alter the tree. Approval History logs the action. Refresh the public site to see newly published records.
4. If the approval operation is interrupted, inspect Master Family Tree and Approval History before attempting again. Avoid editing queue rows after processing. Administrators have access to all submitted personal details; do not publish or share them.

## 5. Final launch checklist
- [ ] Authorize and deploy Apps Script from your Google account.
- [ ] Incognito: site opens; homepage design and English/Malayalam views render.
- [ ] Submit a test registration; verify the row is Pending in the live Sheet.
- [ ] Approve test member using the menu; verify email arrives and sign-in succeeds.
- [ ] Submit test genealogy update; verify pending status; approve using the menu.
- [ ] Confirm pending / consent No records do not show, while a reviewed consented test record does.
- [ ] Remove test records or mark as non-public; confirm the family data and spellings with the committee.
- [ ] If using a separate domain, configure Node server, SSL and hosting; re-run end-to-end tests.

## Files
- website/index.html, styles.css, app.js, emblem.png: VS Code website sources.
- apps-script/Code.gs, Index.html: complete Google-hosted deployment; Index is self-contained.
- server.mjs, package.json, .env.example, .gitignore: optional own-domain Node proxy.
- tests/: simulated checks; run npm test (no real Sheet writes or email).
- website/NotoSansMalayalam-*.ttf and NOTO-FONT-LICENSE.txt: bundled Malayalam typeface for consistent rendering.
- Separate private review HTML/CSV (not in ZIP): read-only full draft genealogy for family committee review. Never host them publicly.

The Apps Script code and website were syntax-checked. A local HTTP preview, simulated browser DOM logic and mocked backend membership/publication flow passed. Full visual browser testing was unavailable in the preparation environment; Google authorization, deployment, live form submission and email delivery must be tested by the owner after deployment. No test applications were inserted into your real Sheet and no email was sent during preparation. The original genealogy and review CSV are private and are not included in this public-source package.
