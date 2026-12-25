# સફાઈ સેતુ · Safai Setu

A Gujarati-first work app for Surat Municipal Corporation (SMC) sanitation staff. It takes a garbage complaint from intake to a **verified** clean-up, with photo evidence, a human decision at every step and a history that cannot be edited.

> **Live demo:** https://safai-setu.ajayvaghela362560.workers.dev (production, deployed from `main`). Staging: https://safai-setu-staging.ajayvaghela362560.workers.dev. See [Deploy](#deploy).
> **Reset:** *Reset demo data* (Help in the field app, or under your name in the officer desk sidebar) puts every sample task back to its starting state, timed from now. It takes about half a minute.
> **Sign in:** pick a demo account on the login screen, or type an employee number below. Every PIN is **1234**.

| Employee no. | Name (fictional) | Role | Opens |
|---|---|---|---|
| `MUK101` | રમેશ વસાવા | Mukadam (gang leader), beat A | Field app (phone) |
| `MUK102` | સુનિતા રાઠોડ | Mukadam, beat B | Field app (phone) |
| `SSI201` | કિરણ દેસાઈ | Sanitary Sub-Inspector | Officer desk |
| `SI301` | નિલેશ પટેલ | Sanitary Inspector (verifies) | Officer desk |
| `CSI401` | હેતલ શાહ | Chief SI (decides appeals) | Officer desk |
| `DHO501` | ડૉ. અમિત જોશી | Deputy Health Officer | Officer desk |

All names, complaints, places and photos are invented. The sample photos carry a "નમૂના ફોટો · DEMO" watermark.

---

## 1. The problem and who it affects

SMC already has a Complaint Management System (CMS). It routes a citizen's complaint to a "Level 1" officer by ward and category, escalates on deadline breach and lets the citizen reopen twice. The work below that officer is invisible to it:

- **Closure is self-certified.** A complaint closes when the officer marks it complied. A photo is needed only "wherever required", and no supervisor checks it. SMC's own analytics flag compliance photos taken more than 1 km from the site.
- **Nothing hands the job down.** The Mukadam whose gang does the cleaning gets the job by phone call, and there is no record of who did it or when.
- **Staff cannot report a spot themselves.** A heap a Sanitary Inspector walks past is not in any system unless a citizen complains.
- **Rejections are unstructured.** "Filed" and "returned" carry free-text remarks, with no reason codes and no appeal.

These come from the case study's verified sources, chiefly SMC's CMS workflow PDF and Complaint Analytics v2.1 ([case study](docs/case-study.md)).

**Who it affects:**
- Mukadams and their gangs, who are judged without evidence of their work.
- SSIs and SIs, who cannot see what is pending or what is risky.
- The Chief SI and Deputy Health Officer, who see escalations only after they happen.
- Citizens, whose complaint "closes" while the garbage stays.

## 2. What the app does

Two apps share one backend. Both are in Gujarati by default, with an English toggle.

- **Field app (phone, offline-first)** for Mukadams: today's work in priority order, the task detail, the in-app camera, reporting a spot, the outbox and help.
- **Officer desk (web, works on a phone too)** for SSIs, SIs and above: a "what to look at first" overview, triage, verification and appeals, the task history and a ward dashboard.

### The workflow (three steps plus an appeal)

```
 Intake ──► 1 Triage ──► 2 Hand-down & clean-up ──► 3 Verification ──► Close in CMS
 CMS · Swachhata · staff     SSI / SI                Mukadam (phone)          SI          (route R1, by a person)
                             accept · merge ·        accept or decline ·      approve ·
                             file · transfer ·       before photo ·           return ──► Mukadam redoes
                             assign + instruction    after photo · submit     or appeals ──► Chief SI decides
                                                                              file
```

| Step | Who | What happens | Human decision |
|---|---|---|---|
| **Overview** | Desk | Counts of overdue, due within 3 h, waiting for triage, waiting for verification (with the high-risk count), appeals and escalations. Then one list of desk work and one list of field work, each in priority order, with chips saying *why* each item is where it is. | — |
| **1 Triage** | SSI / SI | Checks that a complaint is real. Links a probable duplicate (another report within 50 m and 72 h; never merged automatically). Sets type and size, picks a Mukadam (each shows how much open work they have) and edits the Gujarati instruction. Can also file or transfer, with a reason code. | Accept and assign, merge, file, transfer |
| **2 Clean-up** | Mukadam | Accepts, or declines with a reason (for example "needs a JCB", which sends it back to triage). On site, takes the before photo with the in-app camera, then after cleaning takes the after photo from the same spot, with the before photo shown as a ghost overlay. Works without network. | Accept or decline |
| **3 Verification** | SI | Sees before and after side by side with the evidence checks: distance between photos, time gap, GPS accuracy, whether the photo was used before, whether the after photo is the same picture, and late sync. Risky items come first. | Approve, return (reason required) or file |
| **Appeal** | Mukadam → Chief SI | A returned Mukadam can appeal within 3 working days. The SI who returned the work cannot decide its appeal. | Uphold or reject |
| **Close** | SSI / SI | Verified work is closed in the CMS by a person, who records the CMS reference here. | Close; reopen with a reason |

**History.** Every step is an event with who did it, their role, server time and device time, and the reason and note. Each event's SHA-256 hash covers the previous one, so the task page can show "history intact · N entries · hashes verified" or point to the entry where the chain breaks. The database rejects updates to events and to the audit log.

**Priority rule** (`packages/shared/src/priority.ts`, unit tested):
1. Overdue first.
2. Then least time left, in whole hours, against the strictest deadline (CMS 24/48 h, Swachhata 12 h).
3. Then P1 categories.
4. Then reopened work (L2 before L1).
5. Then sites on the garbage-vulnerable-points (GVP) list.
6. Then oldest first.

Work whose clock has stopped (submitted or under appeal) sinks below live work. Escalation goes to the Chief SI at the deadline and to the Deputy Health Officer 24 h later.

## 3. Where AI helps, and why only there

AI is used where the work is **reading and writing**, not deciding. Every suggestion has the same look: a dashed indigo box labelled "AI સૂચન". Each one carries the line "AI only suggests. The decision is yours", and its outcome (accepted, edited or rejected) is stored so its usefulness can be measured.

| Where | What it does | Why it helps | Why it does not decide |
|---|---|---|---|
| Triage | Suggests type and size from the complaint text (Gujarati or English), with a confidence and the reasons | Complaints arrive as free text in two languages; picking the category is routine reading | A wrong category sends the wrong team; the SSI confirms in one tap |
| Assignment | Drafts the Gujarati instruction for the Mukadam (place, type, deadline, photo rules) | Saves typing on a phone, and every Mukadam gets the same clear wording | The officer edits it before sending |
| Verification | "Is garbage still visible?" from the after photo, with a confidence | Points the SI at photos worth a second look | Accuracy on Surat street photos is unknown, and pay or discipline may follow a return |
| Return | Drafts the Gujarati return reason from the failed check, for example "the after photo was taken 1.4 km from the site" | Gives the Mukadam a specific, fair reason instead of "not done" | The SI chooses the reason code and can rewrite the text |

**Modes.** `AI_MODE=mock` (the default) is deterministic and offline:
- Triage uses Gujarati and English keyword rules.
- The after-photo hint comes from image signals the phone computes: a perceptual hash and a sharpness score.
- Drafts use templates.

`AI_MODE=live` calls a Workers AI text model (`@cf/meta/llama-3.1-8b-instruct`) for triage and falls back to the rules on any error. Live after-photo vision is not wired up in this MVP.

## 4. How impact is measured, and why it should work

The ward dashboard (W8) computes these from the app's own records over the last 7 days. Each maps to a KPI in the case study (§8).

| Measure on the dashboard | Definition | Case-study KPI |
|---|---|---|
| On time | Work handed in by its deadline ÷ work handed in | KPI 1, within-deadline rate |
| Complaint to verification (median) | Hours from receipt to verified | KPI 2, resolution time |
| Return rate | Returns ÷ verification decisions | Integrity (KPIs 13 and 15) |
| AI suggestions accepted | Accepted ÷ decided, shown separately for triage and verification | AI usefulness |
| Late syncs | Work that reached the server more than 24 h after it was done | KPI 16, integrity flags |
| Daily received vs verified (chart and table) | Intake against throughput | KPI 4, pending vs completed |
| Per-Mukadam open, overdue, returned, done in 7 days | Team workload, never a ranking | KPI 20, team level only |

**How to prove it.** Run a pilot in one health ward against matched wards in the same zone. The baseline is a 12-month export from SMC's Complaint Analytics (filed, reopen and far-from-site rates). The case study's targets are explicitly assumptions to reset after the baseline, for example P1 within deadline ≥ 90 % by month 6 and reopen rate −30 %. The appeal overturn rate is a fairness check: above 30 % means verifiers need calibration.

**Why it should work:**
- It closes the specific gap SMC's own analytics already measure: far-from-site and self-certified closures.
- Evidence is captured in the app and checked on the server: in-app camera only, before and after within 50 m, server time, and photo reuse blocked city-wide.
- Every job has a named owner and a deadline.
- Every rejection carries a reason and can be appealed, so staff have a reason to use the app rather than game it.

The case study links the field evidence behind these choices: photo reports raising fix rates, named owners with deadlines, random audits catching fraud apps miss, and the harm done by surveillance-style attendance apps.

**Accountability is built on tasks, not on tracking people.** Location is read only while the camera is open. There is no attendance, no tracking outside shifts and no automatic penalty.

## 5. Main technical decisions

| Decision | Why |
|---|---|
| **One Cloudflare Worker** serves the PWA and a Hono API at `/api/v1`, with **D1** (SQLite) and **R2** for photos | No servers to run, a free tier that fits a pilot, and the same code locally (`wrangler dev`) and deployed. The technical design sizes it for 1 lakh staff with zone-sharded D1 ([technical design](docs/technical-design.md)). |
| **Server-authoritative state machine** (`packages/shared/src/domain/task-machine.ts`) shared by client and server | One table of statuses × actions × roles. The phone uses it to show the right buttons; the server enforces it. |
| **Offline-first outbox.** Every field action is an op with a UUIDv7 id, saved in IndexedDB (Dexie), then synced in batches; photos upload first | Mukadams work where the signal is poor. Ops are idempotent (the id is the key), so a retry never double-applies. |
| **Optimistic concurrency; the server wins.** Each op carries the task version it was based on | If two people act on the same task, the later op is kept as a proposal for review rather than overwriting. Its photos are kept as "unattached" evidence. |
| **Hash-chained, append-only events.** SQLite triggers block updates | "A clear history" means one an officer cannot quietly rewrite. The chain is verified on every history read. |
| **Evidence checks on the server** (`apps/api/src/lib/evidence.ts`) | Distance to the before photo (≤ 50 m), time gap, GPS accuracy (≤ 30 m), SHA-256 reuse across tasks, near-identical after photo (dHash), late sync (> 24 h, using the server–device clock offset) and clock jumps. These set a risk tier that orders the verification queue. |
| **In-app camera only**, with no gallery upload. Each photo is resized on the phone to at most 1280 px WebP (quality 0.7) plus a 320 px thumbnail, and hashed (SHA-256 and dHash) before upload | Stops reuse of old photos, and keeps uploads small on 2G/3G. |
| **Gujarati first.** Noto Sans Gujarati; Gujarati digits for quantities, dates and times (codes such as `SS-2612-0010` stay Latin); 16 px body text and 56 px primary buttons in the field app | The users are field staff on low-cost Android phones outdoors. |
| **Every error is RFC 9457 problem+json with a message key** (`err.<code>`) | The phone shows a translated sentence, never a stack trace or raw code. |
| **Mock AI by default** | The demo works offline and deterministically. AI never blocks the workflow. |

**Stack:**
- Frontend: TypeScript, React 19, Vite, Tailwind 4, TanStack Router and Query, Zustand, Dexie, vite-plugin-pwa (Workbox).
- Backend: Hono, Zod, Drizzle (schema types).
- Platform: Wrangler, Cloudflare D1 and R2, Workers AI.

**Where the MVP deliberately differs from the technical design**

| Technical design | MVP | Reason |
|---|---|---|
| OTP or passkey login (Better Auth) | Employee number + demo PIN (PBKDF2, 10k iterations, lockout after 5 tries) | No SMS provider for a demo |
| Presigned R2 upload URLs | `PUT /api/v1/uploads/:sha256` through the Worker; the hash is checked against the body | Simpler; the same integrity guarantee |
| Durable Objects push, Queues for AI | Polling every 30 s; AI runs inline | Fewer moving parts for one ward |
| 9 zone databases | One zone database (`DB_Z01`); the routing code takes the zone from the user | Same code path, one shard |
| Lingui catalogues | A typed `[gu, en]` dictionary (`apps/web/src/lib/i18n.ts`) | Same keys, no build step |
| `ward_daily_stats` rollups | Dashboard computed on read | Small data |
| Map, push notifications, face blur, CMS API sync | Not built; closing in the CMS is a manual step that records the CMS reference | Out of scope for the prototype |
| Near-duplicate photos across tasks (dHash ≤ 8 in the same area) | Exact SHA-256 reuse across tasks is checked; near-duplicates are checked only between a task's own before and after | Exact reuse is the common fraud; the area index comes later |

## 6. How to run it locally

Requirements: Node 22 or newer (CI uses Node 26, see `.node-version`) and pnpm 12.28 (`npm install -g pnpm@12.28.0`). Python is not needed; the sample photos are committed.

```bash
pnpm install
pnpm db:migrate         # creates the local D1 databases (central + zone 01) with demo masters
pnpm build              # builds the PWA into apps/web/dist, which the Worker serves
pnpm dev                # API Worker on :8787 and the Vite dev server on :5173
pnpm seed               # in a second terminal: loads the demo scenarios
```

Open <http://localhost:5173> for development, with hot reload; `/api` is proxied to the Worker. Or open <http://localhost:8787> to try the built PWA exactly as it is deployed, including the service worker and offline mode.

**Trying the field app on a laptop:**
- Headless or camera-less browsers fall back to demo options in the camera: "use a sample photo (demo)" and "I am on site (demo GPS)".
- Anything captured this way is marked "ડેમો" for the SI.
- Use Chrome DevTools → Network → Offline to see the outbox at work.

**Reset.** "ડેમો ડેટા ફરી શરૂ કરો" (in the desk sidebar and in the field Help screen) replays all scenarios with times relative to now.

**Checks:**

```bash
pnpm typecheck          # all packages
pnpm test               # unit tests (priority rule)
pnpm smoke              # 47 end-to-end API checks against a running Worker: all three steps and the business rules
```

### Demo walkthrough

After `pnpm seed`, the data contains the case study's ten scenarios and a week of closed history:

1. A CMS heap with 3 h left at a garbage-vulnerable point. It is first on MUK101's list.
2. A CMS heap 5 h overdue, escalated to the Chief SI.
3. Sweeping not done, with 40 h left.
4. A Swachhata-app report 38 m from #1. Triage shows "probably the same place" and offers to link it; it is never merged automatically.
5. A staff report captured offline that synced 26 h later, flagged as a late sync.
6. An after photo 1.4 km from the before photo. It is high risk, and AI drafts the Gujarati return reason.
7. An after photo identical to one from a closed task. Approval is blocked unless the SI writes an override reason, which is audited.
8. A Mukadam declined because the job needs a JCB, so it is back in triage to re-route.
9. A dead large animal, to transfer to the disposal unit.
10. Debris on a private plot, to file with a reason.

The extras are: a clean submission to approve, a reopened task, a task returned for a blurry photo (redo or appeal) and an appeal waiting for the Chief SI.

**A 5-minute tour:**
1. Sign in as **MUK101** on a phone-sized window and do task SS-…-0010: accept, take the before photo, take the after photo.
2. Sign out, then sign in as **SI301** and open *Verification*. Look at #6 and #7, and approve your own submission.
3. Open *History* on any task to see the chain badge.
4. Sign in as **CSI401** to decide the appeal.

## Deploy

GitHub Actions deploys two branches to Cloudflare:

| Branch | Environment | Worker | Cloudflare resources |
|---|---|---|---|
| `staging` | staging | `safai-setu-staging` | D1 `ss-central-staging`, `ss-zone-01-staging` · R2 `ss-media-staging` |
| `main` | production | `safai-setu` | D1 `ss-central`, `ss-zone-01` · R2 `ss-media` |

Each Worker is served at `https://<worker>.<your-subdomain>.workers.dev`, here https://safai-setu.ajayvaghela362560.workers.dev and https://safai-setu-staging.ajayvaghela362560.workers.dev. Every deploy run's summary shows its URL.

### Branch flow: feature → staging → main

1. Work on a feature branch and open a pull request into `staging`. [CI](.github/workflows/ci.yml) runs on every pull request:
   - typecheck, unit tests and build;
   - a dry run of both deploy configs;
   - the 47-check smoke test against a local Worker.
2. Merging into `staging` runs [Deploy](.github/workflows/deploy.yml): the same checks, the deploy, the smoke test against the staging URL, then a clean reload of the demo data.
3. Open a pull request from `staging` into `main` and merge it with **Create a merge commit**. That deploys production.
   - A pull request into `main` from any other branch fails the "Branch flow" check.
   - The production deploy refuses any commit on `main` that isn't already on `staging`. A squash or rebase merge creates such commits.
4. To redeploy, or to reset the demo data, open Actions → Deploy → Run workflow on `staging` or `main`.

Each deploy runs [tools/cf-deploy.mjs](tools/cf-deploy.mjs), and every step is safe to repeat:
- creates the environment's databases and bucket if they don't exist yet;
- applies pending D1 migrations and deploys the Worker;
- waits for `/api/v1/health`, then loads the demo data on the first deploy.

The database IDs go into a git-ignored generated config, so no Cloudflare IDs are committed.

Each environment's Worker is pinned to run next to its own D1 databases (`placement` in [wrangler.jsonc](apps/api/wrangler.jsonc): Singapore for both, where Cloudflare put the zone databases most queries use). Without it, the Worker runs wherever the request lands, which for Indian free-plan traffic is often Europe, and each of a request's database queries crosses continents. `GET /api/v1/health?db=1` shows the data centre that answered each database and how long it took; the smoke test prints it in every staging deploy log.

> On GitHub Free, a private repository can't have branch protection rules. That's why the pull request check and the production deploy enforce the flow themselves. Making the repository public, or GitHub Pro, lets you also add a ruleset that requires the "Branch flow" and "Typecheck, test, build, smoke" checks before merging.

### One-time setup

Run this once in a terminal, signed in to the GitHub CLI (`gh auth login`) as a repository admin:

```bash
node tools/setup-cloudflare.mjs
```

[tools/setup-cloudflare.mjs](tools/setup-cloudflare.mjs):
- prints a link that opens Cloudflare's "create token" form with these permissions filled in:
  - Workers Scripts: Edit
  - D1: Edit
  - Workers R2 Storage: Edit
  - Account Settings: Read
- reads the token at a hidden prompt, then finds your account ID and checks Workers, D1 and R2 access. If R2 isn't enabled yet, it gives you the page to enable it and waits.
- registers a `workers.dev` subdomain if the account has none. You choose the name.
- saves the two repository secrets through `gh`, which encrypts them before upload.

The token is never printed, written to disk or put on a command line.

To do the same by hand, add the two secrets under Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | an account API token with the four permissions above |
| `CLOUDFLARE_ACCOUNT_ID` | your account ID: Workers & Pages → Account details |

R2 must be enabled in the dashboard; Cloudflare may ask for a payment method even on the free tier.

**How the secrets stay private:**
- GitHub stores them encrypted and masks them in logs.
- The deploy workflow never runs for pull requests, so unmerged code can't read them, and pull requests from forks get no secrets at all.
- Only the two steps that need them receive them. They are never in the environment of `pnpm install`.
- Third-party actions are pinned to commit SHAs.
- No token, account ID or database ID is in the repository, and `.gitignore` blocks `.env` and `.dev.vars` files.

### Deploying from your machine

```bash
read -rs CLOUDFLARE_API_TOKEN && export CLOUDFLARE_API_TOKEN   # paste the token: hidden, not saved in history
export CLOUDFLARE_ACCOUNT_ID=<your account id>
pnpm deploy:staging             # or pnpm deploy:production
pnpm deploy:check               # dry run of both environments, needs no Cloudflare access
```

`node tools/cf-deploy.mjs <env> --reset-demo` deploys and reloads the demo data.

## Repository layout

```
apps/web        PWA: field app (src/field), officer desk (src/supervisor), shared UI, i18n, outbox, photo pipeline
apps/api        Worker: Hono routes, middleware (session, roles, idempotency), commit/transition, evidence, AI, demo seed
packages/shared State machine, priority rule, categories and deadlines, business-rule constants, Zod schemas, hashing
packages/db     D1 migrations (central + zone) and Drizzle schema
tools           Cloudflare setup (setup-cloudflare.mjs) and deploy (cf-deploy.mjs) scripts, seed script, sample-photo and demo-masters generators
.github         CI (every pull request) and Deploy (staging and main branches) workflows
```

## Known limitations

- There is one ward and one zone of data, and the sample photos are synthetic.
- The demo PIN is for the demo only. Production needs OTP or passkeys and device binding (designed in the TDD, not built).
- The mock after-photo hint only knows the image hash and sharpness. It cannot actually see garbage.
- Officers on the desk see changes within 30 s (polling), not instantly.
- The JavaScript bundle is about 190 KB gzipped and not yet split by app.
- The demo reset lifts the append-only triggers for one transaction while it reloads the scenarios. Production would not ship `/demo/*` (it is off unless `DEMO_MODE=1`).
