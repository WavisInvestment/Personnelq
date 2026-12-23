# Progress and Credentials

The single place to see what is built and what is still needed. Last updated: 2026-10-06 (end of Week 6).
Older status snapshots are merged into [docs/archive/build-history.md](docs/archive/build-history.md); this file is the current one. Start page: [README.md](README.md).

## 1. Build progress

| Week | Scope | Status |
|---|---|---|
| 2 | Infrastructure, Docker Postgres, project structure | Done |
| 3 | Auth (JWT + refresh, lockout, forgot/reset password), RBAC tables (roles, permissions, seeds), signup as individual/company/organisation, rate limiting, UI polish | Done |
| 3+ | Platform admin console (companies, individuals, payments, subscriptions, roles, audit log) and seeded platform user | Done |
| 4 | Assessment engine: 10-question snapshot, 50-question OCEAN, server-side scoring, save/resume, locking, history, retake window, results UI | Done |
| 5 | Payments (Paystack), AI insights (Claude), PDF reports, email (Resend), shareable badges, company billing | Done, tested against fake services (see below) |
| 6 | Dashboards and analytics: company dashboard, invitations, team analytics, CSV/PDF export, personality-evolution chart | Done and tested (see below) |
| 7 | Advanced features, optimisation | Partly: badge API/UI and privacy controls done (pulled forward); **company custom assessments done**; **retake-approval workflow done** (see "Launch flows"). Swagger docs, caching, performance work and the E2E suite still to do |
| 7+ | Launch flows found missing in the Weeks 1 to 6 review | **Done and tested**: HR retake approval, email confirmation, account settings with deletion and data download, company roles and a second administrator, plan expiry notices, scheduled clean-up |
| 8 | Testing, hardening, launch preparation | **Code side done** (see "Week 8"). Staging and production deployment wait on the client's accounts and server |

### Week 5 detail
- **Payments:** hosted Paystack checkout, server-set prices, signed webhooks (HMAC-SHA512 over the raw body), amount/currency re-check, idempotent settlement, one payment = one attempt, receipts by email, payment history page. Company subscriptions are bought manually per period (no auto-renew yet).
- **AI insights:** eight sections generated once per result from the five scores only (no name or email sent), validated, saved, never regenerated.
- **PDF report:** download and email-to-self, rendered locally with Puppeteer.
- **Badges:** unguessable link, user-controlled visibility (scores / readings / date), optional message, expiry, instant revoke, view count, public page hidden from search engines.
- **Not configured means not available:** with no keys, checkout/insights/email answer politely ("not available"); snapshot, PDF and badges still work.

### Week 6 detail
- **Joining a company:** admin or HR invites by email (up to 50 at once). Each link works only for the invited address, lasts 14 days, can be resent or cancelled, and is limited by the plan's seats. The invitation page states what the company will see, before the person signs up or in. From the link, the sign-up and sign-in pages show the company and the role (employee) and fill in the invited email, all read-only: the person can't pick a different address, role or account type, and the server refuses a mismatch (invitation sign-ups are always individuals). If the address already has an account, sign-up points to "Sign in instead".
- **Privacy rules (decided with you):** HR sees scores only for results a person took *through the company*, after accepting. Personal results, badges and private attempts are never visible to the company. People can leave at any time and the company stops seeing them at once. Removing a person does the same. Opening one person's result and every export is written to the audit trail.
- **Company covers the attempt:** a member of a company with an active plan takes the full assessment free, for the company, or privately (paying) if they prefer. Results taken for a company are labelled as such on the person's own result page.
- **Company dashboard (admin/HR):** team size, completion, personality distribution, department comparison, recent activity, people list, invitations, CSV export (spreadsheet-formula safe) and a team PDF with no individual scores.
- **Personal progress:** a trend chart across a person's full assessments (first versus latest per trait, changes under 5 points count as steady).
- **Also fixed:** the dashboard still said "badge coming soon"; login/signup now return to an invitation (`?next=`, same-site only); the Prisma migration `company_dashboards` adds the consent timestamp and dashboard indexes.
- **Reminders:** admin or HR can email everyone who hasn't finished. Nobody is reminded more than once every 3 days, and each reminder is recorded in the audit trail.
- **Schools and communities:** the same screens use the right words for the organisation type (school: "Students and staff", "Class or team"; church or community: "Members", "Group"; also practices). The data model is the same.

### Company custom assessments (Week 7)
- **Writing one:** admin or HR creates an assessment in the company dashboard's Assessments tab: a name, sections (each with a weight and what a low, medium or high score means) and statements (reverse-scored option, weight). People answer on the same 5-point agree/disagree scale as the official assessment.
- **Publishing locks it.** A published assessment can't be edited (the database refuses changes to its questions); "Create new version" copies it into a new draft (2.0.0, 3.0.0, ...). Archiving ends attempts in progress and keeps every finished result with its owner. Up to 25 per company.
- **Taking it:** once published, everyone in the company who accepted an invitation sees it on their dashboard under "From <Company>". It is covered by the company plan (no payment), follows the same retake rules, and is clearly labelled as the company's own, not an official PersonnelQ assessment.
- **Scoring:** the server scores each section 0 to 100 like the official assessment (weights and reverse scoring applied), and the overall score is the section scores averaged by section weight. The wording is stored with the result, so later edits never rewrite history.
- **Results for HR:** per-section averages and bands, who has finished, each person's scores, and a CSV export (spreadsheet-formula safe, audited). People see the same privacy notice as for the personality assessment, and leaving the company detaches their custom results too.
- **Kept separate:** custom results never appear in the personality team dashboard, a person's personality profile or progress chart, and have no PDF report, AI insights or badge.
- **Database:** migration `custom_assessments` adds the definition, a question's section and a result's custom scores, and drops the empty placeholder table.

### Design pass (all screens)
- **Confirmations are in-app dialogs**, not the browser's grey box: the seven places that asked (remove a person, leave a company, send reminders, publish, archive or delete, delete a section, retire a badge link) now say exactly what will happen on the button. Destructive ones start with Cancel focused, Esc and clicking outside cancel, and the dialog is accessible (focus is kept inside it).
- **Privacy and Terms pages** are linked from the home footer and from every signed-in page. They are plain-language drafts that describe what the product really does (who sees results, what Paystack, Anthropic and Resend receive, no tracking). **They need review by a lawyer before launch.** Set `CONTACT_EMAIL` so the pages name a real address.
- **Sharing a link** shows a proper preview (title, description and a 1200 x 630 picture, [apps/web/public/og.png](apps/web/public/og.png)). Set `NEXT_PUBLIC_SITE_URL` in production.
- Smaller things: pages fill the phone screen correctly when the address bar moves (`100dvh`), real icons replace hand-drawn ones in alerts, the password eye, admin navigation and account-type choice, a faint paper grain, cards that rise in one after another (off when "reduce motion" is on), and one all-caps label became normal text.
- **Left alone on purpose:** the green-and-paper palette and the fonts (brand), the rounded cards, and pill-shaped status labels.

### Launch flows (the gaps found when Weeks 1 to 6 were reviewed against the original requirements)
- **HR approves retakes** (a locked client decision). Repeating an assessment *through a company* now needs approval: the person asks from their dashboard (or HR allows it first from the People tab), approval lasts 14 days and is used up when the person starts, and nothing is ever overwritten (the new attempt becomes current, the old one stays in their history and is linked). The company's administrators and HR are emailed when someone asks, and the person is emailed when approved. The official assessment always needs approval to repeat through a company; a company-made assessment follows the retake window its author set, and approval is how HR lets someone repeat earlier than that, or when retakes are off. A private retake still follows the 6-month window; an approval never unlocks it. Needs the `approve:retakes` permission (administrators and HR). Declining, withdrawing an unused approval, and expiry are all handled and audited.
- **Email confirmation.** Sign-up emails a 24-hour link (only a hash is stored). Until confirmed a person can browse and take the free snapshot, but can't pay, buy a plan, send invitations or accept one. Invitation sign-ups are confirmed automatically (the invitation email already proved the address) and so is a completed password reset. People who existed before this was introduced are treated as confirmed. A banner on every signed-in page offers to resend.
- **Account page** (`/account`): change name, change email (the address only switches when the new one is confirmed; sign-in keeps using the old one until then), change password (signs out every other device), sign out everywhere, download all your data as one file, and delete your account. Deleting erases results, answers, badges, memberships and sessions and anonymises the account row, because payments and company audit trails point at it. A company's only administrator can't delete while other people depend on the company; a company with nobody else closes with them. Platform staff accounts aren't self-service.
- **Company roles.** Invitations carry a role (employee, HR or administrator; only an administrator can invite above employee). Administrators change anyone's role from the People tab, see an "Administrators and HR" list, and the company always keeps at least one administrator. An administrator can leave once another remains. Every change is audited.
- **Plans that run out.** An hourly job warns administrators 7 days and 1 day before the plan ends, marks it expired on the day, and closes expired invitations and retake approvals and clears stale sign-in sessions and links. The company dashboard shows a clear banner when the plan has ended or ends within a week. Renewing before the end adds time on top (and starts the warnings again). **There is no auto-renew**, so renewal is still a manual payment. Jobs run in production by default; elsewhere set `JOBS_ENABLED=true` (and optionally `JOBS_INTERVAL_MS`). They are safe to run from several API instances at once.
- **A real bug found while testing:** the token refresh and sign-out endpoints had been rejecting every request (the request body class carried no validation rules, so the global validation refused it). In practice people would have been signed out after 15 minutes and sign-out never ended the server-side session. Fixed, with a regression test.
- **Still open from that review** (not launch blockers): "opened" status and editable expiry on invitations, CSV import of invitees, creating a company from an existing individual account, switching between several companies, editing company details, admin console write actions (suspend a user, refunds), a history view for HR, and notification emails for HR beyond retake requests.

### Week 8: testing, hardening, launch preparation
- **One command runs every live check:** `node tests/e2e/run.js` ([tests/e2e/README.md](tests/e2e/README.md)) starts throwaway servers and fake Paystack, Claude and Resend, then runs 12 API suites and 9 browser suites (over 1,100 checks). They were previously scratch files outside the repository. The last full run passed every suite, including on the upgraded website. The API also has 542 unit tests.
- **Security fixes:**
  - The website moved to **Next 15.5 and React 19**, which clears the critical Next.js advisories (the old 14.x line never received the fixes).
  - Unused packages were removed (Redis, bull, and six unused website libraries), including the unused Redis container in the dev compose file.
  - In production the API **refuses to start** with a missing, short, example or identical JWT secret, a non-https website address, or a weak seed password (`apps/api/src/common/startup-checks.ts`).
  - The API no longer announces its version or lists its endpoints at `/api`, and no longer sends `X-Powered-By`.
  - Caddy now also sends `Permissions-Policy` and `Cross-Origin-Opener-Policy` headers.
  - A unit test walks every route and fails if a new public one appears without being listed on purpose, or a signed-in one forgets its permission check. [docs/api-reference.md](docs/api-reference.md) is generated from the same data (the API has 542 unit tests).
- **Accepted dependency risks** (`npm audit` still lists these; none is reachable in how the product runs):

| Package | Why it is not exploitable here |
|---|---|
| puppeteer and its helpers (ws, tar-fs, proxy-agent, extract-zip, get-uri, basic-ftp) | Used only to print PDFs with the server's own installed Chromium. It downloads nothing, uses no proxy and talks to no remote browser. Version 25 fixes them but is ESM-only, which would need a module-system change; revisit after launch |
| tar (critical, via bcrypt's installer) | Runs only while installing dependencies, never at runtime |
| @nestjs/platform-express and multer | Multer is for file uploads; the product has no upload route |
| lodash (via @nestjs/config) | The flagged functions are not used with outside input |
| tailwindcss, postcss, chokidar, braces, micromatch, glob and similar | Build-time tools; they are not in the running website |

  Move Nest to its next major version after launch to clear the first two.
- **API versioning and safe retries (built for company integrations):**
  - **Versions:** every route is now at `/api/v1/...` with an `X-API-Version` header. A breaking change will ship as `/api/v2` beside it, and v1 will stay for at least 12 months after retirement is announced. The health check and the Paystack webhook stay unversioned on purpose, because their addresses are saved elsewhere. The website, deployment files and all test suites were updated. The policy for integrators is in [docs/api-versioning.md](docs/api-versioning.md).
  - **Duplicates are now refused by the database,** not just the app: one waiting invitation per person per company, and one live retake request per person per assessment. Two simultaneous requests end on the same record instead of creating two. An unused approval or invitation past its date no longer blocks a new one.
  - **`Idempotency-Key` header** on the routes that change things (checkout, invitations and resends, reminders, retake requests and approvals, creating company assessments): the first answer is kept for 24 hours and a retry gets that same answer back, marked `Idempotent-Replayed: true`. The same key for a different request is refused; a failed request is not remembered; a request that died halfway frees its key after a minute. The website does not send keys yet (its buttons already guard against double clicks), so this is for integrators and future mobile apps.
  - **Payment webhook log:** every Paystack event is stored (deduplicated by a hash of its body). A repeat of one that worked does nothing; one that failed is retried on Paystack's next delivery or replayed by platform staff (`GET/POST /api/v1/admin/webhook-events`). Events that worked are kept for six months.
  - **Not built yet, and needed for the "companies integrate" goal:** machine-to-machine API keys (scoped, revocable, stored hashed, with their own rate limit and audit trail). Today an integration would have to sign in as a real user with a password. Outgoing webhooks (telling a company's system when someone finishes) and a published OpenAPI file for generating client libraries would follow.
- **Performance:** with 400 finished people in one company the dashboard answers in about 140 ms, the people list in about 130 ms, the CSV export in about 130 ms and the invitations list in about 40 ms ([tests/e2e/11-load.api.js](tests/e2e/11-load.api.js) fails if any of these goes over 1.5 to 2.5 seconds). **No caching layer is needed at this size.** Re-measure if a single company passes a few thousand people.
- **Not done, and why:** a staging and a production deployment (need the client's server, domain and keys, see the credentials list), Swagger UI (the generated route reference covers the need without exposing another page on the live server), and a third-party penetration test (recommended before taking real payments, and listed in the launch checklist below).

### Platform staff and the admin console
- **Platform staff cannot use the user side of the platform.** Their account holds the platform role's permissions and nothing personal, and a guard on every non-admin route answers `403 STAFF_ADMIN_ONLY`: no taking assessments, no results, badges, payments, company pages or personal account page. In the browser, staff who open any user page are sent to `/admin`. They can still sign in, sign out and use the forgot-password link; to use the platform as a person, sign in with a separate personal account. The seeded `admin@personalitybadge.local` is staff only.
- **One individual in full** (`/admin/individuals/:id`, `GET /api/v1/admin/users/:id`, linked from the list): account and security facts (email confirmed, failed sign-ins, lock, signed-in devices, last sign-in), the companies they belong to with role, department and whether they agreed to share results, every assessment with status, attempt and who it was taken for, payments, and whether a public badge exists and how often it was opened. A deleted account shows as an anonymised record.
- **One company in full** (`/admin/companies/:id`, `GET /api/v1/admin/organizations/:id`): contact, plan, seats and billing, people with role, department and progress, invitation counts and the latest ones, retake requests, the company's own assessments with attempt counts, payments and the latest audit entries. People link through to their own page, and individuals link to their companies.
- **What staff do not see:** scores, answers, written insights and badge links, for anyone. Staff can see that someone finished an assessment, never what it said. This matches what the Privacy page promises. Opening a company is written to **that company's audit trail** (`platform.company_viewed`); opening a person is logged on the server.
- **Staff actions** (on those two pages; every one needs a reason where it is destructive, is written to the `StaffAction` audit table and shown under "What staff have done"; read-only support staff see no buttons):
  - Person: unlock a locked account, send a password-reset email, **suspend / restore** (a suspended person gets `403 ACCOUNT_SUSPENDED` at sign-in after a correct password, their sessions end and refresh is refused).
  - Company: **suspend / restore** (`ORGANIZATION_SUSPENDED` on invites, reminders and retake approvals; administrators see the reason on their dashboard; written to the company's audit trail).
  - Payment: **refund** through Paystack (`success → refund_pending → refunded`, reverted on failure with `502 REFUND_FAILED`; a refunded plan payment cancels the plan; the payer is emailed). Refund and password-reset accept an Idempotency-Key.
- **Company administrators and HR are kept out of the personal side too** (`COMPANY_STAFF_NO_ASSESSMENTS` on taking assessments, own results and own reports). In the browser they are sent to `/company`; their menu is Company and Payments.
- **Company admin tools:** every name in the People tab opens a full page for that person (details, invitation history, assessments through the company, retakes; the result itself is a separate, audited "Show result" step); administrators and HR can **pause / restore** a person's access (out of team and seats, results hidden, cannot re-enter by new invitation: `MEMBER_SUSPENDED`) and see a "Company" tab (details, plan, leaders; administrators can edit name and contact).
- **Switching plans is prorated.** Renewing the same plan still stacks a new period on the days left. Choosing a different plan credits the days left on the old one (old price × days left ÷ one period, capped at one period; periods taken as 30/90/365 days), charges the new list price less that credit (never under 10% of it) and starts the new period today. The billing page shows today's price per plan. A plan with fewer seats than people and waiting invitations in use is refused (`409 PLAN_TOO_SMALL`). The subscription always records the list price, so the next switch is credited correctly.
- **Retake approvals need a running plan:** approving or allowing a retake on an ended plan answers `402 SUBSCRIPTION_REQUIRED` (payments off = always allowed).
- **Accounts created from an invitation stay with that company.** Signing up through an invitation link records the company on the account (`User.joined_via_organization_id`); that person can't leave it (`403 CANNOT_LEAVE`, no Leave button, wording on the invitation page and emails). They can still delete their account, and an administrator can still remove them. An existing account that accepts an invitation can leave as before. `GET /me/organizations` returns `can_leave`.
- **Personality classes and tiers.** Eight classes known by code only, CL-01 to CL-08 (no class names anywhere in the product), worked out as the nearest of eight typical score shapes (`scoring/classes.ts`). Each has a description, three strengths, a "worth watching" line and three classes it pairs well with (a pair listing each other rates "strong", one-way "good"). Classes describe a style, never a rank. Tiers are a separate progress step: Explorer (free snapshot), Insight (full assessment), Evolving (two or more full assessments). Both come with the result (`profile_class`, `tier`), show on the results page, dashboard and badge; the badge owner can switch "Personality class" off.
- **Free test = class + short AI analysis, no breakdown.** The free result shows the class and a three-section written analysis (written automatically on first view, saved, one call per result) and no radar, scores or dimension list. The full assessment keeps the dimension breakdown and the eight-section reading.
- **No OCEAN / Big Five wording anywhere users see it.** The five dimensions are shown as Curiosity, Discipline, Energy, Warmth and Sensitivity (letters C D E W S); the landing page, free result, badge, report, team report, CSV headers, emails, terms and the AI prompts use these names. Internal keys (`openness` …, slugs `ocean-snapshot` / `ocean-full`, API field `kind: 'ocean'`) are unchanged, so existing data and links keep working. A migration renamed the two official assessments to "Free personality snapshot" and "Full personality assessment".
- **Company admins and HR can view and compare staff by class.** A new **Classes** tab on the company dashboard (`GET /organizations/:id/classes`, `read:team_results`) shows the team grouped by the eight classes with counts, who is in each (linking to their page) and who each class pairs well with in your team, who has no class yet, the shape of the team (most common class, classes nobody has), and a **Compare two people** tool (strong / good match, different styles, same class, plus how to work with each). An **Auto-match staff** button (`GET /organizations/:id/classes/matches`) suggests pairs from people's classes for a buddy, mentor or project partner: strongest class matches first, optionally preferring people from different departments, an odd person out joins the best pair as a group of three, and **Shuffle matches** gives another set (same seed = same suggestion). It is only a suggestion: nothing is saved or sent, and people without a class yet are left out and counted. **Copy list** copies the pairs as text. The People tab shows each person's class under their name and can filter by class; the CSV export has a Personality class column. It only uses results taken through the company, the same people already listed, and shows no scores.
- **Not built:** editing a person's or company's details from the staff console; machine-to-machine API keys.

### Duplicates and departments
How the system tells records apart, and where it stops you:

| Record | How a duplicate is caught |
|---|---|
| Person (account) | One account per email, **ignoring capitals and spaces**: addresses are stored lower-case, and sign-up, sign-in and password reset all lower-case what is typed. A second sign-up with the same address answers "already registered" (409). The database enforces it too: it refuses any address that is not lower-case, and the address is unique, so a script or future code path can't create a second copy either. |
| Company membership | One membership per person per company (database unique key). |
| Invitation | Same address already in the company, or already waiting, is skipped and reported ("already a member" / "already invited"); addresses in one request are de-duplicated. This is checked by the app, so two simultaneous requests could in theory both pass. |
| Department | Chosen from a fixed list in the website (a select), so spellings don't vary. The server does not hold or check the list; it stores the chosen text tidied (spaces trimmed). The company dashboard groups different capitals and spacing as one department. |
| Payment | Unique payment reference; settling is idempotent, so a repeated webhook or page reload never pays or extends twice. |
| Assessment attempt | One attempt in progress per person per assessment; finishing twice returns the same result. |
| Retake request | A person has at most one live (waiting or approved) request per company and assessment in practice: asking again returns it. This is checked by the app, not a database constraint. |
| Company assessment | A name can repeat (a new version keeps its name and gets the next version number). Two sections can't share a name when publishing. |
| Company name | Not checked: two companies may share a name (each gets its own unique web address). |

**Departments come from a list in the website** ([apps/web/src/lib/departments.ts](apps/web/src/lib/departments.ts)), shown as a select on the invitation form and on each person in the People tab. Companies get a list like Administration, Customer Support, Engineering, Finance, Human Resources, Logistics, Marketing, Operations, Sales and Other; schools get classes and staff groups (Nursery, Primary, Teaching Staff...); communities get groups (Youth, Women, Choir and Music...). To change a list, edit that file. A department typed before the list existed is still shown (marked "not on the list") and nothing is changed behind the scenes.

### Payments master switch
Set `PAYMENTS_ENABLED=false` to run the whole product free, without touching any other setting (keys and prices can stay in place). It takes effect on restart.

| Area | When payments are off |
|---|---|
| Full assessment | Free for everyone: no price, never blocked for payment |
| Checkout (assessment and company plan) | Refused: `503`, code `PAYMENTS_DISABLED`. Nothing is created and Paystack is never called |
| Billing page data | `payments_enabled: false`, `payments_disabled: true`, no plans |
| Company features (invite, accept, remind, company-covered assessments, custom assessments) | Need no plan. Every company counts as "Free" with `FREE_ORGANIZATION_SEATS` people (default 500); the limit is still enforced |
| Payments already in progress | Still settle (webhook and return page), and receipts are still emailed |
| Payment history, admin payments page | Unchanged |
| Existing company subscriptions | Ignored while off (their stored plan limits do not apply), kept for when you switch payments on again |

Switching it back on restores plan checks: companies without an active plan can't invite, and people pay for the full assessment if `ASSESSMENT_PAYMENT_REQUIRED=true`.

### Verification so far
- 515 API unit tests pass, API and web type-check clean, production web build passes.
- Live API checks (payments, company subscriptions, AI, PDF, email, badges, company invitations and dashboards, custom assessments, payments switched off, no-keys instance) and a full browser run pass, **against fake Paystack, Claude and Resend servers**. Nothing has yet been run against the real services.

### Known gaps / decisions still open
- Pricing values are not decided (price and plans are env settings, see below).
- `ASSESSMENT_PAYMENT_REQUIRED` is `false`, so the full assessment is free until switched on.
- Company subscriptions renew manually (no auto-renew yet). Seats are now enforced on invitations and acceptance.
- No cache layer (Redis was removed because nothing used it). Dashboards read straight from the database, which is fine for hundreds of people per company; add caching only if measurements say so.
- Production hosting, domain, backups and monitoring are not set up.

## 2. Third-party credentials and accounts needed

Put these in `apps/api/.env.local` (never commit it). Variable names are in `.env.example`.

| # | Service | What to get | Env variable(s) | Needed for | Required to launch? |
|---|---|---|---|---|---|
| 1 | **Paystack** (payments) | Business account; **secret key** (test `sk_test_…` first, then live `sk_live_…`) | `PAYSTACK_SECRET_KEY` | Checkout, payment verification, webhooks | Yes |
| | | Webhook URL set in Paystack dashboard to `https://<your-api>/api/webhooks/paystack` (no extra secret: signatures use the secret key) | (dashboard setting) | Settling payments reliably | Yes |
| | | Public key (`pk_…`). Not used by the current hosted checkout | `PAYSTACK_PUBLIC_KEY` | Only if inline checkout is added later | No |
| 2 | **Anthropic (Claude API)** | API key from console.anthropic.com with billing enabled | `CLAUDE_API_KEY` (or `ANTHROPIC_API_KEY`); optional `CLAUDE_MODEL` (default `claude-sonnet-5-5`) | Written insights | Yes for insights (feature is hidden-as-unavailable without it) |
| 3 | **Resend** (email) | API key, plus a **verified sending domain** (DNS records) | `RESEND_API_KEY`, `FROM_EMAIL` (an address on the verified domain) | Password resets, receipts, emailed reports | Yes (password reset depends on it) |
| 4 | **PostgreSQL** (production) | Managed database or server; connection string | `DATABASE_URL` | All data | Yes |
| 5 | **Hosting + domain + HTTPS** | Hosts for API and web, a domain, TLS certificates | `FRONTEND_URL`, `NEXT_PUBLIC_API_URL`, `NODE_ENV=production`, `TRUST_PROXY` | Going live; Paystack needs a public HTTPS callback/webhook | Yes |
| 6 | **Chrome or Edge on the API server** | Installed browser (not a credential) | `PUPPETEER_EXECUTABLE_PATH` if not auto-found | PDF reports | Yes for PDFs |

Secrets you generate yourself (not third-party): `JWT_SECRET` and `JWT_REFRESH_SECRET` (long random values, different in production).

Business settings to decide (env): `FULL_ASSESSMENT_PRICE`, `PAYMENT_CURRENCY` (default NGN), `SUBSCRIPTION_PLANS` (JSON), `ASSESSMENT_PAYMENT_REQUIRED`.

Not needed yet: analytics/error-monitoring (not built), social-login providers (not built).

## 3. Go-live checklist (credentials and config)

Before the steps below: run `node tests/e2e/run.js` and `npm test` in apps/api; both should be green on the exact code you are deploying.

1. Create Paystack account, finish business verification, copy the live secret key, add the webhook URL.
2. Create Anthropic key and set a spending limit.
3. Verify the sending domain in Resend, then set `FROM_EMAIL`.
4. Provision production Postgres, run `npx prisma migrate deploy`, then the seed for roles/permissions and platform user (change the seeded platform password).
5. Set all variables above on the API host; set `FRONTEND_URL` and `NEXT_PUBLIC_API_URL` on the web host.
6. Decide prices, set `FULL_ASSESSMENT_PRICE` and `SUBSCRIPTION_PLANS`, then switch `ASSESSMENT_PAYMENT_REQUIRED=true`.
7. Run one real test-mode purchase end to end (Paystack test cards) before using live keys.
8. After deploying, sign up with a real address and confirm the confirmation email arrives (this proves Resend and the sending domain), then check a password reset email too.
9. Open the site in a private window and check that http redirects to https and that the privacy and terms pages show your contact address.
10. Have a lawyer read the Privacy and Terms drafts, and consider a short security test by a third party before taking real payments.
11. Set up the daily database backup and try one restore (see DEPLOYMENT.md).
