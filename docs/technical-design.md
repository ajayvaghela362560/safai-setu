# Cloudflare runs Safai Setu for ₹23,350 monthly

**Safai Setu cannot run for ₹0 a month at 1 lakh staff.** Workers Free stops at 100,000 requests a day per account. That covers about 1,000–2,500 daily users. The medium scenario needs 2.75 million requests a day. The recommended build is one TypeScript Worker, `safai-setu`. It serves a React 19 offline-first PWA as free static assets and a Hono API under `/api`. It stores tasks in ten D1 databases (one central, one per zone) and photos in one R2 bucket. Live updates run through ten hibernating Durable Objects. Photo checks, push notifications and CMS sync run on Queues, and Workers AI gives advisory hints only. On Workers Paid this costs **about $213 a month (≈ ₹23,350 incl. 18% GST)** at medium load in month 12, including AI and OTP. Low load costs about ₹10,960 and high load about ₹44,140. R2 photo storage is the largest line in every scenario, and month 1 costs far less because storage starts empty. The first rollout of about 440 supervisory users fits inside the free quotas. Even so, the minimum realistic production set-up is Workers Paid at $5 (≈ ₹548 with GST) plus usage. It buys a 30-second CPU limit instead of 10 ms, no hard daily stop at 05:30 IST and longer Queue retention. **Compliance constrains the design more than capacity does.** Cloudflare offers no India data residency for D1, R2, Durable Objects or Workers AI on any plan. Its Data Localization Suite is Enterprise-only, and it is not MeitY-empanelled. CERT-In's 2023 hosting rule formally binds only central bodies, but states and smart cities widely adopt it. SMC must decide at the Phase 0 gate between two paths. One is a Cloudflare-native pilot. The other is the exit path built into this design: Hyperdrive to Postgres on a MeitY-empanelled Indian provider, photos in an India object store, and Cloudflare kept at the edge. SMC's realistic user base is about 7,000–15,000 people. The 1 lakh figure is a stress target, and every quota below is calculated against it.

## How this design was made

This document is a Technical Design Document (TDD) for Safai Setu (સફાઈ સેતુ). Safai Setu is the task, evidence and verification layer that sits under SMC's existing complaint management system (CMS). It does not replace the CMS. It takes complaints in through three integration routes: R1 manual link, R2 nightly file and R3 API. It hands each job to a beat. It collects in-app before and after photos, has a second person verify the work, and pushes only verified compliance back to the CMS ([SMC CMS workflow](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf)). The roles, screens (field F1–F8, supervisor W1–W9 and WA), business rules BR-01 to BR-34 and phases come from the Safai Setu case study. They are design inputs here, not open questions.

Every figure and claim carries one of four evidence labels.

| Label | Meaning |
|---|---|
| **V** | Verified on an official vendor, project or government page, read on 24 Dec 2026; link inline |
| **E** | Estimate; the formula is shown. Bundle sizes and CPU timings measured by the research team on 24 Dec 2026 are E (own benchmark) |
| **A** | Assumption about SMC usage, to be replaced by pilot measurements |
| **D** | Design decision |

Prices are Cloudflare list prices in USD. They are converted at **₹92.91 per USD**, the FBIL reference rate for 23 Dec 2026 ([CEIC](https://www.ceicdata.com/en/india/foreign-exchange-rate-reserve-bank-of-india/foreign-exchange-rate-rbi-reference-rate-us-dollars)) (V), plus **18% GST**. Cloudflare has been registered for GST in India since 1 Oct 2023 ([Cloudflare sales tax](https://developers.cloudflare.com/billing/understand/sales-tax/)) (V). Months are 30 days. Daily free quotas reset at 00:00 UTC, which is 05:30 IST.

**Sizing target.** No official SMC headcount was found. Every sanitation figure found falls between 6,000 and 8,000: "more than 8,000 cleaning staff" ([Loktej](https://english.loktej.com/article/29920/surat--municipal-corporation-engaged-in-cleaning-and-health-safety-campaign-at-war-level-after-heavy-rain)) and 6,250–6,500 sanitation workers ([CLRA report](https://clra.in/wp-content/uploads/2025/03/Swept-Aside-Report-English.pdf)) (V, secondary). Adding supervisors, contractors and other departments gives a realistic portal base of about **7,000–15,000 users** (E). This design is sized for the **1 lakh (100,000) registered, 10,000–20,000 concurrent** stress target, so it has roughly 10× headroom over the realistic case. Quotas are never assumed to cover the load: each one is checked with the arithmetic in Sections 1, 14 and 15.

## Summary: ₹0 is out of reach at scale, ₹548 covers the pilot, ₹23,350 covers medium load

**Verdict on ₹0 a month.** It is not possible at 1 lakh staff (E). The account-wide Workers Free cap of 100,000 requests a day equals about 1,800 daily users at the modelled 55 requests each. Several other free caps also break at medium load: Queues 10,000 operations a day, D1 100,000 rows written a day, KV 1,000 writes a day, and Workers AI 10,000 neurons a day ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/); [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)) (V). The 440-user supervisory rollout does fit the free tier. It uses about 24,000 requests and about 13,000 D1 rows written a day, and R2's 10 GB lasts about two months (Section 15). Production still belongs on Workers Paid.

**The stack in one table (D).**

| Layer | Choice |
|---|---|
| Client | React 19.3 + Vite 8.4 PWA (client-only, no SSR), one app with two route trees: field F1–F8 and supervisor W1–W9 + WA |
| UI and styling | Tailwind CSS 4 + shadcn/ui (Radix); Noto Sans Gujarati self-hosted; ECharts 6 lazy-loaded on dashboards only |
| State, routing, i18n | TanStack Query 5 (persisted to IndexedDB), TanStack Router, Zustand; Lingui 6; `Intl` for Gujarati digits and lakh grouping |
| Offline | vite-plugin-pwa (Workbox, `injectManifest`) + Dexie outbox (300 MB cap); `Idempotency-Key` per write; photos keyed by SHA-256 |
| Hosting | One Worker `safai-setu`: static assets + Hono API under `/api` + queue, scheduled, Durable Object and Workflow handlers |
| API | Hono 5.0.5 (pinned), REST JSON `/api/v1` + batched `/api/v1/sync`; Zod 4 on the server, `zod/mini` in the browser; RFC 9457 errors |
| Database | D1 (SQLite): `ss-central` + `ss-zone-01` … `ss-zone-09`; Drizzle 0.45.4; UUIDv7 keys; events archived to R2 after 90 days |
| Files | R2 bucket `ss-media` (`orig/`, `thumb/`, `docs/`, `hold/`, `exports/`, `backups/`, `logs/`); phone-side compression and face blur; presigned PUT |
| Auth | Better Auth 1.7.32: phone OTP for enrollment and recovery only, passkeys for daily login, D1 sessions with a 5-minute signed cookie cache; own beat/ward/zone/city RBAC |
| Real-time | Durable Object `ZoneHub` × 10 (9 zones + city) with WebSocket Hibernation; `partysocket` client; Web Push (VAPID) only, via Queue |
| Background | Queues (photo checks, push, CMS sync, each with a dead-letter queue), Cron (SLA sweep + snapshots every 5 min), Workflows (nightly CMS file, archiving) |
| Maps | MapLibre 6 lazy-loaded; Protomaps PMTiles extract of Surat (5.2 MB) from R2; Turf on the phone; H3 res 10/9 in the Worker |
| AI (advisory) | Workers AI Clef-flash + ResNet-50 through AI Gateway, paced by a Queue; labelled "AI સૂચન" (BR-16) |
| Edge security | Free-zone DDoS and managed WAF, Turnstile on OTP, Workers rate-limit binding, `RateGate` Durable Object for exact OTP limits |
| Observability | Workers Logs (20% sampled successes, all errors), Logpush → R2 180 days, Workers Analytics Engine for business events |

**Minimum realistic monthly cost.** The headline is the medium scenario at month 12, optimised and including AI and OTP: **≈ $213 ≈ ₹23,350 incl. GST**. Low comes to ≈ $100 ≈ ₹10,960 and high to ≈ $403 ≈ ₹44,140 (E). Before OTP, the medium optimised figure is $194.69 (≈ ₹21,345). Cloudflare base plus usage without AI or SMS is $177.41 at medium. The pilot needs only the $5 base (≈ ₹548) and a few rupees of SMS. Section 15 breaks down every line.

> **Compliance gap (read before building).** Storage jurisdictions for D1, R2 and Durable Objects are only `eu`, `us` and `fedramp`. `apac` is a best-effort hint, not an India guarantee ([D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/); [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/); [DO data location](https://developers.cloudflare.com/durable-objects/reference/data-location/)) (V). Workers AI is marked "not compatible" with Regional Services ([DLS compatibility](https://developers.cloudflare.com/data-localization/compatibility/)) (V). The Data Localization Suite is an "Enterprise-only paid add-on" ([DLS](https://developers.cloudflare.com/data-localization/)) (V). Cloudflare does not appear on MeitY's 28-entry empanelled CSP list ([MeitY CSP list](https://www.meity.gov.in/static/uploads/2026/07/67d60a5d921f8ee21b41a4aba21d1695.pdf)) (V). CERT-In's 2023 guidelines say to host "only at the designated data centres of Government or Cloud Service providers empanelled by MeitY". They are issued for central ministries and their bodies, but states and smart-city SPVs adopt them in practice ([CERT-In guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf)) (V). The exit path is Hyperdrive + Postgres on a MeitY-empanelled provider in India, photos on an India object store, and Cloudflare kept at the edge (Sections 10 and 20).

## 1. Users and workload model: 1 lakh registered becomes 1,000 requests a second sustained

Three user counts drive three different limits, so the model keeps them apart. **Registered users** (100,000 in every scenario) set the size of the identity tables, the one-time enrollment SMS bill and the monthly OTP bill. **Daily active users (DAU)** set request, row and photo volumes. **Peak concurrent users** set WebSocket counts and the per-second load on each zone database. Peak comes at shift start: health ward offices work 07:00–11:00 and 14:30–17:30 ([South Zone B RTI 01](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/01.pdf)) (V). The role mix is 85% field staff (Mukadam, SSI, optional kamdar), 13% supervisors (SI, Chief SI, command-centre operator, contractor supervisor) and 2% managers (Deputy Health Officer, HQ, vigilance, corporators) (A). Requests per user per day are 40 for field staff, 150 for supervisors and 80 for managers. The weighted mean is 0.85 × 40 + 0.13 × 150 + 0.02 × 80 ≈ **55** (E).

| Item | Low | Medium | High |
|---|---|---|---|
| Registered users | 100,000 | 100,000 | 100,000 |
| Daily active users (DAU) | 25,000 | 50,000 | 80,000 |
| Peak concurrent users | 5,000 | 10,000 | 20,000 |
| Tasks per day (field DAU × 0.4 / 0.5 / 0.6; field = 85% of DAU) | 8,500 | 21,250 | 40,800 |
| Photos per day (tasks × 3) | 25,500 | 63,750 | 122,400 |
| Photo data per day at 200 KB | 5.1 GB | 12.8 GB | 24.5 GB |
| Task events per day (tasks × 8) | 68,000 | 170,000 | 326,400 |
| API requests per day (DAU × 55; field 40, supervisor 150, manager 80) | 1.38M | 2.75M | 4.40M |
| Real-time messages per day (events × 3) | 204,000 | 510,000 | 979,200 |
| Push notifications per day (tasks × 2) | 17,000 | 42,500 | 81,600 |
| Sustained peak (one request per user every 20 s) | 250 req/s | 500 req/s | 1,000 req/s |
| Burst peak (×3) | 750 req/s | 1,500 req/s | 3,000 req/s |
| WebSockets open at peak | 5,000 | 10,000 | 20,000 |
| Photo storage per year | 1.9 TB | 4.7 TB | 8.9 TB |
| Task rows per year | 3.1M | 7.8M | 14.9M |
| Event rows per year | 24.8M | 62.1M | 119M |

All rows are E built on A inputs. Three photos per task means before, after and one report or extra photo. Eight events per task cover the state machine: created, triaged, assigned, accepted, started, submitted, checked and verified.

**Peak load on each database.** At the high burst of 3,000 requests a second spread over nine zones, each zone database sees about 330 requests a second (E). Each zone database runs one query at a time. A 1 ms query allows about 1,000 queries a second ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) (V). If each request makes one batched round trip costing 1–2 ms, a zone database is 33–67% busy at burst. A zone 1.5× the average size (A) would come close to saturation. Medium sustained load is about 55 requests a second per zone, roughly 10% busy. This arithmetic makes three things mandatory rather than nice to have. Field writes go through `/sync` batches. Sessions are validated from the cookie cache, not the central database. Dashboards are served from KV snapshots. With those in place, the central database sees at most one session read per user every 5 minutes: 20,000 ÷ 300 s ≈ 67 reads a second at the high peak (E).

**Real-time arithmetic.** Twenty thousand sockets across 10 `ZoneHub` objects is 2,000 per object. The ceiling is 32,768 hibernatable WebSockets per object ([DO State API](https://developers.cloudflare.com/durable-objects/api/state/)) (V). The high-load 979,200 messages a day, spread over an 8-hour working window (A), average about 34 a second city-wide, or about 3 a second per object. The soft limit is about 1,000 requests a second per object ([DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/)) (V).

**Pilot check (440 supervisory users, the case study's first rollout).** Requests: 440 × 55 ≈ 24,000 a day, under the free 100,000. Tasks: about 220 a day, giving 220 × 51 + 440 × 4 ≈ 13,000 D1 rows written a day, under the free 100,000. Queue operations: about 220 × 6 messages × 3 ≈ 4,000 a day, under the free 10,000. R2 grows by about 145 MB a day, so the free 10 GB lasts about the first two months (all E).

## 2. Technology comparison matrix: the options that fail are the ones built for servers

The matrix below covers every layer the brief names. Three filters decide most rows. Does the option run natively on Workers with D1? Does it keep the phone bundle small enough for 2–3 GB Android phones? Is it actively maintained under an open licence? Versions are the npm `latest` tags on 24 Dec 2026 (V); gzip sizes are E (own benchmark).

### Client side

| Layer | Option | Evidence | Verdict |
|---|---|---|---|
| Framework | **React 19.3 + Vite 8 SPA** | 67 KB gzip runtime; Cloudflare's React guide deploys it as static assets with `run_worker_first: ["/api/*"]` ([React guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/)) | **Chosen** (D) |
| | Next.js 16 via OpenNext | Needs the Node.js runtime; Node middleware is experimental ([OpenNext](https://opennext.js.org/cloudflare)); the Worker runs on every page request | Rejected: no SEO need, and every navigation would be billed |
| | React Router 8 framework mode | Viable with `ssr:false`; data-mode router is 36 KB gzip vs TanStack Router's 30 KB | Not needed |
| | SvelteKit 3 / SolidStart 2 | Smaller runtimes; lose the shadcn, TanStack persistence and Better Auth React ecosystem | Rejected on ecosystem fit and hiring |
| | Preact 11 | 5 KB gzip | Fallback only if the field bundle misses its budget; Radix under `preact/compat` untested |
| UI library | **Tailwind 4.3 + shadcn/ui (Radix)** | Components are copied into the repo, so only the ones used ship; Tailwind's floor is Chrome 111 ([Tailwind compatibility](https://tailwindcss.com/docs/compatibility)) | **Chosen** |
| | Mantine 9 | 200 KB gzip full package ([Bundlephobia](https://bundlephobia.com/package/@mantine/core@9.9.1)) | Reasonable alternative; heavier |
| | Ant Design 6 | 451 KB gzip, 47 runtime dependencies ([Bundlephobia](https://bundlephobia.com/package/antd@6.7.4)) | Rejected for low-end phones |
| Charts | **ECharts 6 (modular)** | 196 KB gzip, canvas rendering, Apache-2.0 ([echarts](https://www.npmjs.com/package/echarts)) | **Chosen**, dashboard routes only |
| | Recharts 3 / uPlot | 144 KB / 22 KB gzip | Recharts for small SVG charts; uPlot for time series only |
| Server state | **TanStack Query 5.108** | 13 KB gzip; `setMutationDefaults` + persister resume paused mutations ([mutations guide](https://tanstack.com/query/latest/docs/framework/react/guides/mutations)) | **Chosen** |
| Routing | **TanStack Router 1.172** | 30 KB gzip; typed params and search params | **Chosen** |
| UI state | **Zustand 5.1** | 0.5 KB gzip | **Chosen** for camera, language and connectivity state only |
| i18n | **Lingui 6** | 6 KB gzip, compile-time PO catalogs | **Chosen**; i18next (22 KB gzip) is the simpler fallback |
| Offline store | **Dexie 4 + Workbox 7 via vite-plugin-pwa 2** | Dexie 32 KB gzip; Workbox replays queued requests ([workbox-background-sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync)) | **Chosen** |
| | Zero / PowerSync / Electric | Need Postgres plus a long-running sync service; no D1 support ([Zero self-host](https://zero.rocicorp.dev/docs/self-host); [PowerSync](https://docs.powersync.com/intro/powersync-overview)) | Rejected: incompatible with D1 |
| | Replicache / RxDB / TinyBase | Replicache archived ([GitHub](https://github.com/rocicorp/replicache)); RxDB large; TinyBase suits small shared documents | Rejected |
| Maps | **MapLibre GL 6.23 + PMTiles** | 259 KB gzip, WebGL2 required ([MapLibre v6](https://newreleases.io/project/github/maplibre/maplibre-gl-js/release/v6.0.0)); lazy-loaded | **Chosen** |
| | Leaflet 1.9.4 | 42 KB gzip; stable line dates from 2023, 2.0 still beta | Fallback renderer |
| | Public OSM tiles / Nominatim | Offline use and prefetch prohibited ([OSM tile policy](https://operations.osmfoundation.org/policies/tiles/)); no client autocomplete ([Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/)) | Rejected by policy |
| Photo capture | **`getUserMedia` + canvas WebP** | `<input capture>` still offers existing files ([MDN capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture)) | **Chosen** (in-app camera only) |
| | browser-image-compression | Last release 2023-03-06 | Rejected as stale |

### Server and platform side

| Layer | Option | Evidence | Verdict |
|---|---|---|---|
| Hosting | **Workers Static Assets** | Asset requests "free and unlimited" ([static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)); Cron, Queue consumers, rate limiting and Logpush are Workers-only ([migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)) | **Chosen** |
| | Cloudflare Pages | Functions billed as Workers; Durable Objects and Workflows need a separate Worker ([Pages limits](https://developers.cloudflare.com/pages/platform/limits/)) | Rejected |
| API framework | **Hono 5.0.5** | 7 KB gzip Worker; built-in middleware; typed RPC client ([Hono RPC](https://hono.dev/docs/guides/rpc)); ESM-only v5 ([release](https://github.com/honojs/hono/releases/tag/v5.0.0)) | **Chosen**, pinned exactly |
| | itty-router 5 / chanfana 3 / plain fetch | Smaller, or OpenAPI-first; fewer middleware | Not chosen |
| Validation | **Zod 4 (server) + `zod/mini` (browser)** | Classic Zod costs 92 KB gzip in a browser; `zod/mini` 5 KB; Valibot 1 KB | **Chosen** |
| ORM | **Drizzle 0.45.4 + drizzle-kit** | "fully supports the Cloudflare D1 database" ([Drizzle D1](https://orm.drizzle.team/docs/connect-cloudflare-d1)); 18 KB gzip | **Chosen** |
| | Prisma 8 | D1 support "in Preview"; transactions "ignored and run as individual queries" ([Prisma D1](https://www.prisma.io/docs/orm/overview/databases/cloudflare-d1)) | Rejected: breaks atomic writes |
| | Kysely + kysely-d1 | Dialect last published 2025-04-19 ([kysely-d1](https://www.npmjs.com/package/kysely-d1)) | Rejected as stale |
| Relational DB | **D1, sharded 1 central + 9 zones** | 10 GB per database, not raisable; single-threaded ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) | **Chosen** |
| | One D1 for the city | Medium load fills 10 GB in about 100 days and one thread saturates at peak | Rejected |
| | Hyperdrive + Postgres | Unlimited queries on Paid, pooling included ([Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/)); database bill outside Cloudflare | **Exit path** |
| | Supabase Pro / Neon / Firestore | Supabase $25/mo with 500 realtime connections ([Supabase pricing](https://supabase.com/pricing)); Firestore free 50K reads/day ([Firebase pricing](https://firebase.google.com/pricing)); none MeitY-empanelled | Rejected |
| Auth | **Better Auth 1.7.32** | Phone OTP plugin, D1 sessions, cookie cache ([session management](https://better-auth.com/docs/concepts/session-management)) | **Chosen** |
| | Lucia / Auth.js / OpenAuth | "deprecated in March 2025" ([Lucia](https://lucia-auth.com/)); "now part of Better Auth" ([Auth.js](https://authjs.dev/)); "currently in beta" ([OpenAuth](https://github.com/anomalyco/openauth)) | Rejected |
| Real-time | **Durable Objects + Hibernation** | No duration charge while hibernated; outgoing messages free ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)) | **Chosen** |
| | Polling | 15,000 users polling every 30 s = 14.4M requests a day (E) | Degraded fallback only |
| | SSE from a Worker | One-way; still needs a Durable Object to fan out | Rejected |
| Push | **Web Push (VAPID) via `@pushforge/builder`** | Zero-dependency, lists Workers support ([PushForge](https://github.com/draphy/pushforge)); Chrome endpoints are FCM, so no Firebase project ([web.dev push](https://web.dev/articles/push-notifications-overview)) | **Chosen**, version pinned |
| | `web-push` npm | Relies on Node-specific crypto | Rejected on Workers |
| | SMS / WhatsApp alerts | ₹0.115–0.25 per message ([Meta WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing); [MSG91](https://msg91.com/in/pricing/sms)) | Rejected for alerts; OTP only |
| Images | **Phone-side compression to R2** | $0 transformation cost | **Chosen** |
| | Cloudflare Images transformations | $0.50 per 1,000 after 5,000 free ([Images pricing](https://developers.cloudflare.com/images/pricing/)); $897–$4,497/month at 10k–50k reports a day (E) | Rejected on cost |
| AI hint | **Clef-flash + ResNet-50** | $0.038/M input tokens, no output charge, documented image-token rule ([clef-flash](https://developers.cloudflare.com/workers-ai/models/clef-flash/)) | **Chosen**, advisory |
| | Llama 3.2 11B Vision | ~3× the cost; English-only for image+text ([model card](https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/MODEL_CARD_VISION.md)) | Fallback for free-text explanations |
| Testing | **Vitest 5 + `@cloudflare/vitest-plugin`, Playwright 1.66** | Tests run inside workerd with simulated D1, R2, DO and Queues ([Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)) | **Chosen** |

## 3. Final stack and justification: one Worker, one language, ten databases

**One deployable keeps a small municipal IT team in control (D).** SMC's Information Systems Department has about 40 staff, of whom about 10 are technical officers ([ISD RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Information%20Systems/02.pdf)) (V). The Worker `safai-setu` carries everything. Its fetch handler serves static assets and the Hono API under `/api`. Its queue handler consumes the photo-check, push and CMS-sync queues. Its scheduled handler runs the SLA sweep and snapshots every 5 minutes and archiving nightly. It also exports the `ZoneHub` and `RateGate` Durable Object classes and the Workflow classes for the nightly CMS file and archiving. One domain means first-party cookies and no CORS for the app itself. A team splits the Worker only when a limit or a separate release cadence forces it.

**TypeScript runs end to end without code generation.** Shared Zod schemas in `packages/schemas` validate on both sides. Hono's typed RPC client gives the React app compile-time checks on every call. Drizzle gives typed SQL. A pure-TypeScript domain package holds the state machine and BR rules, and the browser, the Worker and the tests all import it. Hono and Drizzle both run on Node.js and Postgres. That makes the compliance exit path a driver and adapter swap rather than a rewrite. Dialect differences between SQLite and Postgres still need migration work.

**Static assets make the PWA shell free.** Requests to static assets "are free and unlimited". Only requests that invoke the Worker are billed ([static assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)) (V). `run_worker_first` is therefore limited to `/api/*`. Workers Caching stays off, because "requests served from the Worker's cache are billed at the same per-request rate", including asset requests ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)) (V).

**The field bundle gets a hard budget: under 200 KB gzip before maps (D).** The measured parts add up as follows: React 67, Dexie 32, TanStack Router 30, TanStack Query 13, Better Auth client 12, Lingui 6, `zod/mini` 5, Zustand 0.5. That is about 166 KB gzip (E, own benchmark), leaving about 34 KB for app code. MapLibre (259 KB) and ECharts (196 KB) load only on the routes that need them. The two Gujarati font weights add about 75 KB as precached static files ([@fontsource/noto-sans-gujarati](https://www.npmjs.com/package/@fontsource/noto-sans-gujarati)) (V). If the budget fails on a 2 GB test phone, Preact is the documented fallback.

**Supported devices (D).** The baseline is Android 10+ with current Chrome. Chrome 138 is the last release for Android 8 and 9, and those phones "no longer receive any feature updates or security patches" ([Chromium PSA](https://groups.google.com/a/chromium.org/g/chromium-dev/c/vEZz0721rUY)) (V). They are therefore best effort. The PWA features Safai Setu needs exist in Chrome 138. Passkeys work on Android 9+ ([Google passkeys](https://developers.google.com/identity/passkeys/supported-environments)) (V). The case study planned a native Android app for Phase 2. This design replaces that with the PWA. A Trusted Web Activity wrapper for Play Store distribution remains an option because it reuses Chrome and the same code.

**Version pins (V, npm registry on 24 Dec 2026; exact pins in `package.json`).**

| Package | Version | Note |
|---|---|---|
| react / vite | 19.3.1 / 8.4.6 | `@cloudflare/vite-plugin` 2.2.3 |
| hono | 5.0.5 | Exact pin; ESM-only; fall back to 4.13.x if a middleware lags |
| zod | 4.6.7 | `zod/mini` in shared schemas; `@hono/standard-validator` 0.4.3 |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 | Plan the 1.0 upgrade when it leaves RC |
| better-auth | 1.7.32 | Check the `@better-auth/telemetry` default before go-live |
| @tanstack/react-query / react-router | 5.108.9 / 1.172.1 | |
| dexie / vite-plugin-pwa | 4.4.7 / 2.0.0 | Workbox 7.4.1 |
| maplibre-gl / pmtiles / h3-js | 6.23.1 / 4.5.0 / 4.5.0 | Test h3-js on workerd in Phase 0 |
| partysocket / @pushforge/builder | 1.3.0 / 2.0.5 | Single-maintainer push library: vendor-copy it |
| wrangler / vitest / @cloudflare/vitest-plugin / @playwright/test | 4.177.0 / 5.1.2 / 1.13.2 / 1.66.1 | `cloudflare/wrangler-action` v4.1.3 |

`compatibility_date` is set to 2026-08-04 or later with `nodejs_compat`, which Better Auth needs for `node:crypto` and `AsyncLocalStorage` ([Better Auth on Cloudflare](https://better-auth.com/docs/guides/cloudflare.md)) (V).

## 4. Cloudflare services evaluated: Workers Paid is the floor, Enterprise is the only residency fix

Every service below was checked against its official pricing and limits pages on 24 Dec 2026. Free means the Workers Free plan or the Free zone plan. Paid means Workers Paid at $5 a month per account.

| Service | Free tier (V) | Paid tier (V) | Fit for Safai Setu | Decision (D) |
|---|---|---|---|---|
| **Workers** | 100,000 requests/day; 10 ms CPU per request; 50 subrequests; error 1027 at the cap ([limits](https://developers.cloudflare.com/workers/platform/limits/)) | 10M requests + 30M CPU-ms included; $0.30/M and $0.02/M CPU-ms after; up to 5 min CPU (30 s default); no egress fee ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | Free covers about 1,800 DAU at 55 requests each | **Paid** |
| **Static assets** | Free and unlimited; 20,000 files, 25 MiB each | 100,000 files | PWA shell, fonts, ward polygons | **Used**; Workers Caching off |
| **Pages** | 500 builds/month; Functions billed as Workers ([Pages limits](https://developers.cloudflare.com/pages/platform/limits/)) | Same billing | Lacks Cron, Queue consumers and rate limiting natively | **Not used** |
| **D1** | 5M rows read/day, 100k written/day, 500 MB per database, 5 GB total, 10 databases | 25B reads + 50M writes/month included, then $0.001/M and $1.00/M; 10 GB per database (fixed); $0.75/GB-month over 5 GB; Time Travel 30 days ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)) | Medium writes 38.5M/month; per-zone size at month 12 is 2.15 GB | **1 central + 9 zone databases**; replication off |
| **R2** | 10 GB-month, 1M Class A, 10M Class B, free egress | $0.0185/GB-month Standard for new accounts from 1 Jan 2027; Class A $4.50/M, Class B $0.36/M ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)) | Medium adds 14 GB a day | **`ss-media` bucket**; Standard class in year 1 |
| **KV** | 100k reads, 1,000 writes/day | 10M reads + 1M writes/month, then $0.50/M and $5.00/M; changes can take 60 s or more to appear ([KV pricing](https://developers.cloudflare.com/kv/platform/pricing/); [how KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/)) | Read-mostly data only | **Masters, config, flags, 5-minute dashboard snapshots; never sessions** |
| **Durable Objects** | SQLite-backed only; 100k requests/day, 13,000 GB-s/day | 1M requests + 400k GB-s/month, then $0.15/M and $12.50/M GB-s; incoming WebSocket messages billed 20:1 ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)) | 20,000 sockets ÷ 10 = 2,000 per object | **`ZoneHub` × 10, `RateGate`** |
| **Queues** | 10,000 operations/day; 24 h retention ([Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/)) | 1M operations/month, then $0.40/M; 4–14 days retention | Medium: 127,500 messages a day ≈ 380,000 operations | **3 queues + dead-letter queues** |
| **Workflows** | 3,000 steps/day; 10 ms CPU per step | 500k steps/month included, then $0.80 per 100k ([Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/)) | Nightly jobs only: a few thousand steps a month | **CMS file + archiving**; per-task SLA uses Cron instead |
| **Cron Triggers** | 5 per account; 10 ms CPU | 1,000 per account; 15 min CPU for intervals of 1 h or more; UTC only ([Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)) | Two schedules | **`*/5 * * * *` and `30 19 * * *`** (01:00 IST) |
| **Turnstile** | Unlimited challenges, 20 widgets, 10 hostnames per widget ([Turnstile plans](https://developers.cloudflare.com/turnstile/plans/)) | Ephemeral IDs Enterprise-only | Abuse guard for OTP | **OTP request and enrollment only** |
| **CDN / cache** | Unmetered DDoS, 10 Cache Rules, Smart Tiered Cache ([plans](https://www.cloudflare.com/plans/network-cdn.md); [Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/)) | Pro $20–25/mo, Business $200–250/mo | Assets are versioned; photos are private | **Free zone**; measure India routing in Phase 0 |
| **WAF / rate limiting** | 5 custom rules (no regex), 1 rate-limit rule (IP, 10 s) ([rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)) | Pro 2 rules, Business 5 | Coarse IP flood guard | **1 zone rule + Workers binding per user** |
| **Bot Fight Mode** | Free | — | "may challenge API or mobile app traffic" and cannot be bypassed ([Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)) | **Off on the API zone** |
| **Analytics Engine** | 100k data points/day | 10M points/month, then $0.25/M; not billed yet; 3-month retention ([AE pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/)) | One point per task event: 5.1M a month at medium | **Business events only** (dataset `ss_events`) |
| **Observability (Workers Logs)** | 0.5 GB/day, then ingestion stops until 00:00 UTC; 7 days | 50 GB ingest + 10 GB-month included; $0.25/GB after ([Observability pricing](https://developers.cloudflare.com/observability/pricing/)) | 7-day retention fails CERT-In's 180 days | **20% head sampling of successes, all errors** |
| **Workers Logpush** | Not on Free | 10M logged requests/month included, then $0.05/M; can write to R2 ([Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/)) | The 180-day request-log archive | **To `ss-media/logs/requests/`** |
| **Workers AI** | 10,000 neurons/day; fails after | $0.011 per 1,000 neurons above the daily free amount ([Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)) | Clef-flash pair check ≈ 8.13 neurons | **Advisory hints, paced by Queue** |
| **AI Gateway** | Analytics, caching and rate limiting free ([AI Gateway pricing](https://developers.cloudflare.com/ai-gateway/reference/pricing/)) | Logs follow Observability pricing | Cost guard | **In front of Workers AI; payload logging off** |
| **Images** | 5,000 unique transformations/month | $0.50 per 1,000 | Too expensive at photo volume | **Not used** |
| **Hyperdrive** | 100k queries/day | Unlimited; up to about 1,500 origin connections ([Hyperdrive limits](https://developers.cloudflare.com/hyperdrive/platform/limits/)) | Exit path | **Kept ready, not used** |
| **Zero Trust Access** | 50 users free; $7/user/month after ([Zero Trust plans](https://www.cloudflare.com/plans/zero-trust-services/)) | — | Fine for the admin console only | **`/admin` and ops tools only** |
| **Data Localization Suite** | Enterprise-only; India has Regional Services but not Customer Metadata Boundary ([region support](https://developers.cloudflare.com/data-localization/region-support/)) | Enterprise | Only Cloudflare-native way to keep processing in India | **Not available on this budget** |

**India edge routing is a measured risk, not an assumption.** Cloudflare lists **22 Indian data-centre cities**, Ahmedabad and Jamnagar among them. Surat is not on the list ([Cloudflare network](https://www.cloudflare.com/network/)) (V, read 24 Dec 2026). One researcher note listed "Surat" as a 23rd city. That entry is Surat Thani in Thailand, and this design rejects it. Independent tests in Sep 2025 and on 14 Dec 2026 found Free and Pro traffic on Jio and Airtel served from Europe or Singapore at 133–186 ms. Business and Enterprise traffic stayed in Mumbai at 37–66 ms ([punits.dev](https://punits.dev/blog/cloudflare-latency-india); [deepakness.com](https://deepakness.com/blog/cloudflare-india-routing/)) (V, community tests). That routing also means a Free-zone Worker can process staff data in Europe. The design copes in two ways. The offline-first client keeps round trips down by batching. Phase 0 measures the `colo` field of `/cdn-cgi/trace` from Jio, Airtel, Vi and BSNL SIMs in Surat before anyone spends $200 a month on a Business zone.

## 5. System architecture: phone, edge Worker, ten databases, one bucket

### High level

The phone is the first system of record, which is unusual. Every field action is written to the Dexie outbox before the network is tried, and the server treats a late arrival as normal (BR-22, BR-25). Everything else runs inside one Cloudflare account. The diagram shows only the cross-boundary calls: OTP delivery, Web Push, the CMS and the dormant exit path.

```mermaid
flowchart LR
  subgraph CL["Clients"]
    FP["Field PWA F1-F8<br/>Android Chrome, Dexie outbox"]
    SV["Supervisor web W1-W9, WA<br/>desktop and tablet"]
  end
  subgraph CF["Cloudflare account: Free zone + Workers Paid"]
    EDGE["DNS, TLS, DDoS, managed WAF<br/>1 IP rate-limit rule, 5 custom rules"]
    W["Worker safai-setu<br/>static assets + Hono /api<br/>queue + scheduled handlers"]
    TS["Turnstile"]
    ZH["ZoneHub x10<br/>9 zones + city, hibernating WebSockets"]
    RG["RateGate<br/>exact OTP limits"]
    SNAP["KV SNAP<br/>masters, flags, snapshots"]
    DC[("D1 ss-central<br/>identity, roles, masters, indexes")]
    DZ[("D1 ss-zone-01 ... 09<br/>tasks, events, photos, verdicts")]
    R2[("R2 ss-media<br/>orig thumb docs hold exports backups logs tiles")]
    Q["Queues Q_PHOTO, Q_PUSH, Q_CMS<br/>each with a dead-letter queue"]
    WF["Workflows WF_NIGHTLY, WF_ARCHIVE"]
    AI["AI Gateway to Workers AI<br/>Clef-flash, ResNet-50"]
    OBS["Workers Logs 7 d, Logpush to R2<br/>Analytics Engine ss_events"]
  end
  subgraph EX["Outside Cloudflare"]
    OTP["MSG91 DLT SMS<br/>WhatsApp auth template"]
    WP["Browser push services<br/>FCM endpoints"]
    CMS["SMC CMS<br/>R1 manual, R2 file, R3 API"]
    EXIT["Exit path: Postgres + object store<br/>MeitY-empanelled CSP in India"]
  end
  FP --> EDGE
  SV --> EDGE
  EDGE --> W
  FP -. "presigned PUT" .-> R2
  W --> TS
  W --> RG
  W --> ZH
  W --> SNAP
  W --> DC
  W --> DZ
  W --> R2
  W --> Q
  W --> WF
  R2 -. "object-create event, orig/ only" .-> Q
  Q --> W
  W --> AI
  W --> OBS
  W --> OTP
  W --> WP
  W <--> CMS
  W -. "Hyperdrive, if SMC requires" .-> EXIT
```

### Low level: inside the Worker

The Worker exports these entry points from `apps/portal/worker/index.ts` (D):

| Entry point | Triggered by | Work |
|---|---|---|
| `fetch` | HTTPS and WebSocket upgrade | Static assets for every path that matches a file, without invoking code. `/api/*` goes to Hono. `/api/v1/realtime` upgrades are forwarded to `ZoneHub` |
| `queue` | `Q_PHOTO`, `Q_PUSH`, `Q_CMS` batches | Photo checks and AI hint; Web Push delivery; CMS compliance sync (R3) or staging for the nightly file (R2) |
| `scheduled` | `*/5 * * * *` | SLA sweep, escalation pushes, KV dashboard snapshots, reconciliation of photos stuck in `pending_upload` |
| `scheduled` | `30 19 * * *` (01:00 IST) | Starts `WF_NIGHTLY` and `WF_ARCHIVE` |
| Durable Object classes | Worker stubs | `ZoneHub` (live updates; instances `zone-01` … `zone-09` and `city`), `RateGate` (one instance per hashed phone number) |
| Workflow classes | Cron | `NightlyCmsFile` (route R2 file to `exports/cms/`), `ArchiveWorkflow` (events > 90 days, tasks > 13 months, legal-hold copies, log exports, incremental backups) |

**Every API request runs the same middleware chain, in this order (D):** request ID → session check → role and scope check → choose the zone database → Zod validation → handler → audit write. The session step validates the `__Host-ss_session` cookie from Better Auth's signed cookie cache. It reads `ss-central` at most once every 5 minutes per session and calls the `RL_USER` rate-limit binding keyed on the user ID. The scope step resolves the user's role assignments, cached in the cookie payload, against the resource's ward. The zone step picks one of `DB_Z01` … `DB_Z09` from the resource's zone, or from the user's own zone for creates. The handler builds one `db.batch()` that holds the business rows, the history event, the `sync_ops` record and the change-sequence bump. That batch is the only transaction D1 offers ([D1 Database API](https://developers.cloudflare.com/d1/worker-api/d1-database/)) (V). Every state change is checked against the transition table in `packages/shared/domain/task-machine.ts`, the same file the phone imports. The audit step writes `audit_log` rows for sensitive reads, such as an original photo view or an export, and an Analytics Engine data point for business events. It uses `ctx.waitUntil()` so the response is not delayed. Broadcasts to `ZoneHub` and queue sends also run after commit inside `waitUntil`, so a slow fan-out never fails a write.

**Task states follow the case study exactly (D).** The main path is New → Triaged → Assigned → Acknowledged → InProgress → Submitted → UnderVerification → Verified → Closed. The branches are Merged, Filed, Transferred, Returned, Appeal and Reopened. A task becomes Verified when a supervisor approves it. It becomes Closed only when `Q_CMS` records the CMS acknowledgement. For route R1 that acknowledgement is the SI's "copied to Employee Connect" click.

**Zones map to databases by a fixed table (D).** Zone order follows SMC's list ([SMC zones](https://www.suratmunicipal.gov.in/Zones/Functions)) (V):

| Zone | D1 database | Binding | `ZoneHub` instance | KV snapshot key |
|---|---|---|---|---|
| West | `ss-zone-01` | `DB_Z01` | `zone-01` | `snap:zone:01` |
| Central | `ss-zone-02` | `DB_Z02` | `zone-02` | `snap:zone:02` |
| North | `ss-zone-03` | `DB_Z03` | `zone-03` | `snap:zone:03` |
| East-A | `ss-zone-04` | `DB_Z04` | `zone-04` | `snap:zone:04` |
| East-B | `ss-zone-05` | `DB_Z05` | `zone-05` | `snap:zone:05` |
| South-A | `ss-zone-06` | `DB_Z06` | `zone-06` | `snap:zone:06` |
| South-B | `ss-zone-07` | `DB_Z07` | `zone-07` | `snap:zone:07` |
| South-West | `ss-zone-08` | `DB_Z08` | `zone-08` | `snap:zone:08` |
| South-East | `ss-zone-09` | `DB_Z09` | `zone-09` | `snap:zone:09` |
| City | `ss-central` | `DB_CENTRAL` | `city` | `snap:city` |

**Caching runs in four layers, nearest first (D).** The first is the service worker, which precaches the app shell, fonts, ward polygons and the Surat PMTiles file. The second is TanStack Query persisted to IndexedDB, so task lists render from the last sync. The third is the Workers Cache API at the serving location, for masters JSON and PMTiles range responses. The fourth is KV snapshots, for dashboards (`snap:zone:03`, read with a 60-second cache TTL). Workers Caching stays off because it would turn free asset hits into billed requests.

**City-wide reads avoid fan-out.** A Worker invocation can hold only 6 simultaneous D1 connections ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) (V). A live query across nine zone databases would therefore queue. HQ and command-centre views read the `snap:city` snapshot and the nightly CSVs in `exports/`. They query a zone database directly only on drill-down.

## 6. Cloudflare service integration and request flows: four journeys cover the system

### Bindings: the whole integration in one table

| Binding | Service | Resource | Used by |
|---|---|---|---|
| `ASSETS` | Static assets | `dist/client` | `fetch` (SPA fallback `single-page-application`) |
| `DB_CENTRAL` | D1 | `ss-central` | Sessions, roles, masters, cross-zone indexes, security log |
| `DB_Z01` … `DB_Z09` | D1 | `ss-zone-01` … `ss-zone-09` | Tasks and everything attached to them |
| `MEDIA` | R2 | `ss-media` | Photo reads, documents, exports, archives, backups, tiles |
| `SNAP` | KV | `ss-snap` | Masters, config, feature flags, dashboard snapshots |
| `Q_PHOTO`, `Q_PUSH`, `Q_CMS` | Queues | `ss-photo`, `ss-push`, `ss-cms` (+ `-dlq`) | Producers in `fetch`; consumers in `queue` |
| `ZONEHUB` | Durable Object | class `ZoneHub` | WebSocket fan-out |
| `RATEGATE` | Durable Object | class `RateGate` | OTP send limits: 3 per number per hour, 10 per day |
| `AI` | Workers AI | via AI Gateway `safai-setu` | `Q_PHOTO` consumer only |
| `EVENTS` | Analytics Engine | dataset `ss_events` | One data point per task event |
| `RL_USER` | Rate limiting | `simple` 120 per 60 s per user (A) | Session middleware |
| `WF_NIGHTLY`, `WF_ARCHIVE` | Workflows | `NightlyCmsFile`, `ArchiveWorkflow` | Nightly cron |

Secrets (set with `wrangler secret put`, never in the repo): the R2 S3 key pair (for presigned URLs), the VAPID private key, the OTP gateway key, the session secret and the Turnstile secret (D). The CMS inbound HMAC key is one more secret, added in P2 when route R3 starts.

### Flow A: a Mukadam captures evidence with no signal, and it syncs later

```mermaid
sequenceDiagram
  autonumber
  participant P as Field PWA
  participant W as Worker /api/v1/sync
  participant C as D1 ss-central
  participant Z as D1 ss-zone-03
  participant R as R2 ss-media
  participant Q as Q_PHOTO consumer
  participant H as ZoneHub zone-03
  P->>P: Camera, WebP, SHA-256, dHash, face blur on thumb, write op to Dexie outbox
  Note over P: Offline. F6 shows waiting to send
  P->>W: POST /sync {deviceId, cursor z03:184467, clockOffsetMs, ops: [task.start]}
  W->>C: reserve sha256 in photo_hash_index (BR-03)
  W->>Z: batch: sync_ops + task_events + photos(pending_upload) + tasks InProgress + seq bump
  W-->>P: results [applied, version], upload links (10 min, bound to size and SHA-256), changes, cursor
  P->>R: PUT orig/03/2026/12/sha256.webp and thumb/03/2026/12/sha256.webp
  R-->>Q: object-create event (orig/ prefix only)
  Q->>R: GET object, re-hash, size and type checks
  Q->>Z: photo_checks: distance, time gap, upload lag, near-duplicate dHash
  Q->>Q: AI hint via AI Gateway (after-photo pairs only)
  Q->>H: broadcast {t: photo.checked, w: ward, id, v}
  H-->>P: hint over WebSocket; supervisors refetch
```

The phone uploads straight to R2 through presigned PUT URLs, so photo bytes never pass through Worker CPU. Presigned URLs work only on the S3 API domain, support PUT, and can sign `Content-Type`. The R2 Workers binding cannot create them, so the Worker signs them with `aws4fetch` and the R2 S3 key pair ([R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)) (V). The bucket needs a CORS rule for the app origin (V, same page). Each link is valid for 10 minutes and is bound to the file's size and SHA-256 (D). The consumer hashes the stored object again, so a bypass of the signing is caught as well. The event notification fires on `PutObject`, and a prefix filter limits it to `orig/`. The result is exactly one queue message per photo ([R2 event notifications](https://developers.cloudflare.com/r2/buckets/event-notifications/)) (V). The 5-minute cron re-checks photos left in `pending_upload` for more than an hour. That covers lost events, because the docs do not state the delivery guarantee.

### Flow B: a supervisor verifies, and compliance flows back to the CMS

```mermaid
sequenceDiagram
  autonumber
  participant S as SSI or SI (W3)
  participant W as Worker POST /tasks/{id}/verify
  participant Z as D1 zone
  participant H as ZoneHub
  participant QP as Q_PUSH consumer
  participant QC as Q_CMS consumer
  participant CMS as SMC CMS
  S->>W: {decision: approve, attempt: 1} + Idempotency-Key
  W->>Z: guarded INSERT verifications, SELECT ... WHERE NOT EXISTS (closer or after-photo uploader = verifier)
  alt guard inserted 0 rows (BR-13)
    W-->>S: 403 problem+json, key err.sod.self_verify
  else approved
    W->>Z: same batch: task UnderVerification to Verified, event, cms_sync(ready), seq bump
    W-->>S: 200 {version}
    W->>H: broadcast task.updated
    W->>QP: push to Mukadam, in shift hours
    W->>QC: message {taskId, route}
    alt route R3
      QC->>CMS: POST compliance + verified after photo
      CMS-->>QC: acknowledgement
      QC->>Z: task Verified to Closed
    else route R1 or R2
      QC->>Z: mark ready for SI copy (R1) or nightly file (R2); Closed on acknowledgement
    end
  end
```

`Q_CMS` sends a message to its dead-letter queue after 10 failed attempts. Screen WA lists dead-lettered items and offers "replay", which re-enqueues them with the same idempotency key, so the CMS never receives a duplicate compliance (D). New complaints and citizen reopenings arrive the other way, on `POST /api/v1/cms/inbound` signed with HMAC. The nightly route-R2 file is served at `GET /api/v1/cms/export/{date}`.

### Flow C: enrollment once, passkey every day

The IT admin first preloads the roster with employee number, mobile, role and scope. Self sign-up is disabled. At F1 the user enters an employee number, solves Turnstile and receives an OTP on the roster mobile. `RateGate` decides whether a send is allowed. Better Auth's phone-number plugin defaults to a 6-digit code that expires after 300 s, with 3 attempts ([phone number plugin](https://better-auth.com/docs/plugins/phone-number)) (V). After verification the device is registered and the user registers a passkey. Every later login is a passkey assertion: one P-256 signature check, with no SMS cost. Lost-phone recovery needs an OTP plus SSI approval (Section 9).

### Flow D: SLA sweep and snapshots every 5 minutes

The cron handler visits each zone database and runs one indexed query on `(next_due_at)` for tasks whose next escalation step is due. It writes `sla_escalations` rows, bumps the change sequence and sends Web Push to the people the ladder names, only within shift hours. It then recomputes about 40 snapshot keys and writes them to KV: city, 9 zones and the cluster and ward-group summaries. 40 keys × 288 runs × 30 days ≈ 0.35M writes a month, inside the 1M included (E). Per-task Workflows would cost about 4 steps per task: roughly 3M steps a month at medium, or about $20 a month once step billing starts (E). The sweep replaces them because escalation is a timer check, not a long-running process.

## 7. Database design: nine zone databases that never exceed 4.2 GB

### Which data lives where

D1 caps each database at 10 GB, and that cap "cannot be increased". Each database runs one query at a time ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) (V). Splitting by zone gives every zone its own 10 GB and its own thread. At month 12 the zone databases hold **0.86, 2.15 and 4.12 GB** at low, medium and high load (E, Section 14). The high case keeps more than half the cap in reserve. The central database holds only what is city-wide or needed before the zone is known.

| Database | Tables | Why there |
|---|---|---|
| `ss-central` | Better Auth `user`, `session`, `account`, `verification`, `passkey`; `staff`, `role_assignments`, `beat_owners`, `devices`, `recovery_requests`, `push_subscriptions`; masters `zones`, `wards`, `election_wards`, `beats`, `categories`, `reason_codes`, `sla_rules`, `contractors`, `config`; cross-zone `task_directory`, `source_links`, `photo_hash_index`; `security_log`; `sync_ops` (central-scoped writes) | Login happens before scope is known. CMS numbers and photo hashes must be unique city-wide (BR-03). Masters are small and change rarely |
| `ss-zone-01` … `09` (identical schema) | `tasks`, `task_sources`, `task_events`, `assignments`, `photos`, `photo_checks`, `documents`, `verifications`, `appeals`, `duplicate_candidates`, `sla_escalations`, `notifications`, `cms_sync`, `gvp`, `gvp_checks`, `audit_log`, `task_proposals`, `legal_holds`, `sync_ops`, `ward_daily_stats`, `seq_counter`, `display_counters`, `archive_manifest` | Everything about one task commits in one zone batch. Foreign keys hold inside the zone |

Cross-database references, such as `tasks.mukadam_id` pointing to a `staff` user in `ss-central`, are checked by the application because D1 has no cross-database constraints. Cross-database writes are not atomic either. The design uses a fixed order. First, the city-wide uniqueness slot is reserved in `ss-central` (`photo_hash_index`, `source_links`). Second, the zone batch commits. Third, the 5-minute cron releases reservations that are more than an hour old with no matching zone row, and fills any missing `task_directory` rows (`tasks.indexed_at IS NULL`).

### IDs that can move between databases

Every primary key is a **UUIDv7 stored as TEXT** (D). The time-ordered prefix keeps B-tree inserts local. IDs never collide across databases, so a task transferred from zone 03 to zone 07 keeps its ID, events and photo keys. The phone mints IDs for anything it creates offline: tasks, events (`opId`) and photos. The outbox item, the idempotency key and the database row therefore share one identifier. A short human number such as `03-2612-000123` (zone, yymm, sequence) comes from `display_counters` when the task first reaches the server. Until then the phone shows the last six characters of the UUID. Numbers are kept as TEXT or as INTEGER epoch milliseconds, never as floats. D1 export keeps only JavaScript's 52-bit number precision ([D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/)) (V).

### Entity relationships

```mermaid
erDiagram
  ZONES ||--o{ WARDS : contains
  WARDS ||--o{ BEATS : contains
  BEATS ||--o{ BEAT_OWNERS : "roster versions"
  STAFF ||--o{ ROLE_ASSIGNMENTS : holds
  STAFF ||--o{ DEVICES : uses
  DEVICES ||--o{ PUSH_SUBSCRIPTIONS : receives
  STAFF ||--o{ SESSION : "Better Auth"
  TASK_DIRECTORY ||--|| TASKS : "indexes (cross-db)"
  SOURCE_LINKS }o--|| TASK_DIRECTORY : "CMS or Swachhata no."
  TASKS ||--o{ TASK_SOURCES : "linked sources"
  TASKS ||--o{ TASK_EVENTS : "append-only history"
  TASKS ||--o{ ASSIGNMENTS : "hand-downs"
  TASKS ||--o{ PHOTOS : evidence
  PHOTOS ||--o| PHOTO_CHECKS : "server checks + AI hint"
  TASKS ||--o{ DOCUMENTS : attachments
  TASKS ||--o{ VERIFICATIONS : attempts
  VERIFICATIONS ||--o| APPEALS : "one appeal per return"
  TASKS ||--o{ DUPLICATE_CANDIDATES : "BR-01 pairs"
  TASKS ||--o{ SLA_ESCALATIONS : "ladder steps"
  TASKS ||--o{ NOTIFICATIONS : "push log"
  TASKS ||--o{ CMS_SYNC : "compliance out"
  GVP ||--o{ TASKS : "recurring spot"
  GVP ||--o{ GVP_CHECKS : "daily checks"
  TASKS ||--o{ LEGAL_HOLDS : "dispute holds"
  TASKS ||--o{ TASK_PROPOSALS : "BR-23 losers"
  PHOTO_HASH_INDEX ||--|| PHOTOS : "city-wide hash"
```

### Tables, keys and indexes (SQLite DDL for D1)

Drizzle schema files in `packages/db` generate this SQL. It is shown here so that reviewers can check keys and indexes. Indexes follow the rule "equality filters first, then the sort column", as in `(ward_id, status, due_at)`. Each index adds at least one row written whenever an indexed column changes ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)) (V). The index list is therefore a budget: nothing is added without checking `meta.rows_written` in a test.

```sql
-- =====================================================================
-- ss-central  (binding DB_CENTRAL)
-- Times are INTEGER epoch ms (UTC). IDs are UUIDv7 TEXT unless noted.
-- =====================================================================

-- Masters ---------------------------------------------------------------
CREATE TABLE zones (
  id          TEXT PRIMARY KEY,                 -- '01'..'09'
  code        TEXT NOT NULL UNIQUE,             -- 'WEST','CENTRAL','NORTH','EAST_A',...
  name_en     TEXT NOT NULL,
  name_gu     TEXT NOT NULL,
  db_binding  TEXT NOT NULL UNIQUE              -- 'DB_Z01'..'DB_Z09'
);
CREATE TABLE wards (                            -- health (sanitation) wards
  id              TEXT PRIMARY KEY,
  zone_id         TEXT NOT NULL REFERENCES zones(id),
  code            TEXT NOT NULL UNIQUE,
  name_en         TEXT NOT NULL,
  name_gu         TEXT NOT NULL,
  cluster_code    TEXT,                         -- Chief SI grouping (display only)
  polygon_version INTEGER NOT NULL DEFAULT 1,   -- GeoJSON ships as a static asset
  active          INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX wards_zone ON wards (zone_id);
CREATE TABLE election_wards (                   -- corporator scope; ids 'EW-01'..'EW-30'
  id TEXT PRIMARY KEY, number INTEGER NOT NULL UNIQUE, name TEXT NOT NULL
);
CREATE TABLE beats (
  id       TEXT PRIMARY KEY,
  ward_id  TEXT NOT NULL REFERENCES wards(id),
  code     TEXT NOT NULL,
  name     TEXT NOT NULL,
  active   INTEGER NOT NULL DEFAULT 1,
  UNIQUE (ward_id, code)
);
CREATE TABLE categories (
  id                  TEXT PRIMARY KEY,
  code                TEXT NOT NULL UNIQUE,     -- 'HEAP','SWEEP','DEAD_ANIMAL','BIN','DEBRIS','BURNING'
  name_en             TEXT NOT NULL,
  name_gu             TEXT NOT NULL,
  default_priority    TEXT NOT NULL CHECK (default_priority IN ('P1','P2')),
  default_deadline_h  INTEGER NOT NULL,         -- 24 (P1) or 48 (P2) until CMS values arrive
  cms_subcategory     TEXT
);
CREATE TABLE reason_codes (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('decline','file','transfer','return','appeal','dismiss','override','cancel','reopen')),
  code        TEXT NOT NULL,
  label_en    TEXT NOT NULL,
  label_gu    TEXT NOT NULL,
  reroute_to  TEXT,                             -- BR-09 automatic re-route target
  active      INTEGER NOT NULL DEFAULT 1,
  UNIQUE (kind, code)
);
CREATE TABLE sla_rules (                        -- BR-17: strictest clock wins
  id              TEXT PRIMARY KEY,
  category_id     TEXT NOT NULL REFERENCES categories(id),
  source          TEXT NOT NULL CHECK (source IN ('cms','swachhata','staff','cctv','route_miss','gvp_check')),
  deadline_h      INTEGER NOT NULL,
  effective_from  INTEGER NOT NULL,
  effective_to    INTEGER,
  approved_by     TEXT NOT NULL
);
CREATE INDEX sla_rules_lookup ON sla_rules (category_id, source, effective_from);
CREATE TABLE contractors (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, contract_no TEXT NOT NULL UNIQUE, d2d_zone TEXT NOT NULL
);
CREATE TABLE config (                           -- source of truth; copied to KV SNAP
  key TEXT PRIMARY KEY, value_json TEXT NOT NULL CHECK (json_valid(value_json)),
  updated_by TEXT NOT NULL, updated_at INTEGER NOT NULL
);

-- Identity, roles, devices --------------------------------------------
-- Better Auth generates: user(id, name, phoneNumber UNIQUE, phoneNumberVerified, role, banned, ...),
-- session(id, userId, token UNIQUE, expiresAt, ipAddress, userAgent, ...), account, verification (OTP),
-- passkey(id, userId, publicKey, credentialID UNIQUE, counter, deviceType, backedUp, transports, ...).
CREATE TABLE staff (
  user_id       TEXT PRIMARY KEY REFERENCES user(id),
  employee_no   TEXT NOT NULL UNIQUE,           -- same number as the CMS back office
  designation   TEXT NOT NULL,
  employer      TEXT NOT NULL CHECK (employer IN ('SMC','CONTRACTOR')),
  contractor_id TEXT REFERENCES contractors(id),
  home_zone_id  TEXT REFERENCES zones(id),
  status        TEXT NOT NULL CHECK (status IN ('active','suspended','transferred','retired')),
  session_class TEXT NOT NULL CHECK (session_class IN ('field','officer')),
  lang          TEXT NOT NULL DEFAULT 'gu',
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE TABLE role_assignments (                 -- RBAC scope; effective-dated (BR-30)
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES staff(user_id),
  role        TEXT NOT NULL CHECK (role IN ('MUKADAM','SSI','SI','CHIEF_SI','DYHO','HQ','COMMAND_CENTRE',
                                            'CONTRACTOR','CORPORATOR','VIGILANCE','IT_ADMIN','KAMDAR')),
  scope_type  TEXT NOT NULL CHECK (scope_type IN ('beat','ward','zone','city')),
  scope_id    TEXT NOT NULL,                    -- beat id, ward id ('EW-..' for corporators), zone id, 'city'
  valid_from  INTEGER NOT NULL,
  valid_to    INTEGER,
  granted_by  TEXT NOT NULL,
  approved_by TEXT,                             -- Chief SI / DyHO for field roles
  reason      TEXT
);
CREATE INDEX ra_user ON role_assignments (user_id, valid_to);
CREATE INDEX ra_scope ON role_assignments (scope_type, scope_id, role);
CREATE TABLE beat_owners (                      -- roster: who owns each beat, when
  id               TEXT PRIMARY KEY,
  beat_id          TEXT NOT NULL REFERENCES beats(id),
  mukadam_user_id  TEXT REFERENCES staff(user_id),
  ssi_user_id      TEXT REFERENCES staff(user_id),
  effective_from   INTEGER NOT NULL,
  effective_to     INTEGER,
  status           TEXT NOT NULL CHECK (status IN ('proposed','approved','rejected')),
  proposed_by      TEXT NOT NULL,
  approved_by      TEXT,
  decided_at       INTEGER
);
CREATE INDEX bo_beat ON beat_owners (beat_id, status, effective_from);
CREATE TABLE devices (
  id            TEXT PRIMARY KEY,               -- deviceId sent on every /sync
  user_id       TEXT NOT NULL REFERENCES staff(user_id),
  ua_hash       TEXT NOT NULL,
  activated_at  INTEGER NOT NULL,
  last_seen_at  INTEGER,
  blocked_at    INTEGER,                        -- lost phone: /sync refuses at once
  blocked_by    TEXT
);
CREATE UNIQUE INDEX devices_one_active ON devices (user_id) WHERE blocked_at IS NULL;
CREATE TABLE recovery_requests (                -- lost phone: OTP + SSI approval
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES staff(user_id),
  otp_verified_at INTEGER, approver_id TEXT, approved_at INTEGER,
  status TEXT NOT NULL CHECK (status IN ('open','approved','rejected','expired')), created_at INTEGER NOT NULL
);
CREATE TABLE push_subscriptions (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  device_id    TEXT NOT NULL REFERENCES devices(id),
  endpoint     TEXT NOT NULL UNIQUE,
  p256dh       TEXT NOT NULL,
  auth         TEXT NOT NULL,
  created_at   INTEGER NOT NULL,
  last_ok_at   INTEGER,
  failures     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX push_user ON push_subscriptions (user_id);

-- Cross-zone indexes ----------------------------------------------------
CREATE TABLE task_directory (
  task_id     TEXT PRIMARY KEY,
  zone_id     TEXT NOT NULL REFERENCES zones(id),
  ward_id     TEXT NOT NULL,
  display_no  TEXT NOT NULL UNIQUE,
  created_at  INTEGER NOT NULL,
  moved_from  TEXT,                             -- previous zone after a transfer
  archive_key TEXT                              -- R2 key once archived after 13 months
);
CREATE TABLE source_links (                     -- external numbers are unique city-wide
  source       TEXT NOT NULL CHECK (source IN ('cms','swachhata','cctv','route_miss')),
  external_id  TEXT NOT NULL,
  task_id      TEXT NOT NULL,
  reserved_at  INTEGER NOT NULL,
  PRIMARY KEY (source, external_id)
);
CREATE TABLE photo_hash_index (                 -- BR-03 exact reuse blocked city-wide
  sha256      TEXT PRIMARY KEY,
  photo_id    TEXT NOT NULL,
  task_id     TEXT NOT NULL,
  zone_id     TEXT NOT NULL,
  reserved_at INTEGER NOT NULL,
  confirmed   INTEGER NOT NULL DEFAULT 0
);

-- Security log (30 days hot; nightly NDJSON to R2 logs/security/, kept 365 days)
CREATE TABLE security_log (
  id          TEXT PRIMARY KEY,
  at          INTEGER NOT NULL,
  user_id     TEXT,
  event       TEXT NOT NULL,                    -- 'otp.sent','otp.blocked','login.passkey','device.blocked','role.changed',...
  outcome     TEXT NOT NULL CHECK (outcome IN ('ok','fail','blocked')),
  ip_hash     TEXT,
  colo        TEXT,                             -- serving Cloudflare location, for routing audits
  detail_json TEXT CHECK (detail_json IS NULL OR json_valid(detail_json))
);
CREATE INDEX seclog_at ON security_log (at);
CREATE INDEX seclog_user ON security_log (user_id, at);
CREATE TABLE sync_ops (                         -- idempotency store, 7 days
  op_id          TEXT NOT NULL,                 -- = Idempotency-Key (UUIDv7)
  user_id        TEXT NOT NULL,
  request_sha256 TEXT NOT NULL,
  status         TEXT NOT NULL,
  result_json    TEXT NOT NULL,
  created_at     INTEGER NOT NULL,
  PRIMARY KEY (user_id, op_id)
);
CREATE INDEX sync_ops_age ON sync_ops (created_at);

-- =====================================================================
-- ss-zone-01 .. ss-zone-09  (bindings DB_Z01..DB_Z09; identical schema)
-- =====================================================================
CREATE TABLE seq_counter (name TEXT PRIMARY KEY, value INTEGER NOT NULL);   -- 'change' drives sync cursors
INSERT INTO seq_counter VALUES ('change', 0);
CREATE TABLE display_counters (yymm TEXT PRIMARY KEY, value INTEGER NOT NULL);

CREATE TABLE gvp (                              -- garbage-vulnerable points (hotspot register, W5)
  id                 TEXT PRIMARY KEY,
  code               TEXT NOT NULL UNIQUE,
  ward_id            TEXT NOT NULL,
  landmark           TEXT,
  lat REAL NOT NULL, lng REAL NOT NULL,
  h3_r10             TEXT NOT NULL,
  owner_user_id      TEXT,
  check_frequency    TEXT NOT NULL DEFAULT 'daily',
  camera_ref         TEXT,
  root_cause         TEXT,
  status             TEXT NOT NULL CHECK (status IN ('active','transformed','reopened','retired')),
  clean_streak_days  INTEGER NOT NULL DEFAULT 0,  -- BR-32
  recurrence_count   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX gvp_ward ON gvp (ward_id, status);

CREATE TABLE tasks (
  id               TEXT PRIMARY KEY,            -- UUIDv7, minted on the phone or the server
  display_no       TEXT NOT NULL UNIQUE,
  zone_id          TEXT NOT NULL,
  ward_id          TEXT NOT NULL,               -- health ward
  election_ward_id TEXT,                        -- corporator view
  beat_id          TEXT,
  category_id      TEXT NOT NULL,
  source           TEXT NOT NULL CHECK (source IN ('cms','swachhata','staff','cctv','route_miss','gvp_check')),
  status           TEXT NOT NULL CHECK (status IN ('New','Triaged','Assigned','Acknowledged','InProgress',
                     'Submitted','UnderVerification','Verified','Closed',
                     'Merged','Filed','Transferred','Returned','Appeal','Reopened')),
  priority         TEXT NOT NULL CHECK (priority IN ('P1','P2')),
  severity         TEXT CHECK (severity IN ('S','M','L')),
  lat REAL NOT NULL, lng REAL NOT NULL, accuracy_m REAL,
  h3_r10           TEXT NOT NULL,               -- BR-01 duplicate search (cell + neighbour ring)
  h3_r9            TEXT NOT NULL,               -- heatmaps
  landmark         TEXT,
  description      TEXT,
  reporter_id      TEXT,
  mukadam_id       TEXT,
  ssi_id           TEXT,
  contractor_id    TEXT,                        -- contractor closures verified by SMC staff only
  gvp_id           TEXT REFERENCES gvp(id),
  merged_into      TEXT REFERENCES tasks(id),
  transferred_to   TEXT,                        -- target zone id when status = 'Transferred'
  received_at      INTEGER NOT NULL,            -- first receipt in any channel (BR-07, BR-17)
  due_at           INTEGER NOT NULL,            -- strictest deadline
  next_due_at      INTEGER,                     -- next escalation step for the 5-minute sweep
  risk_tier        TEXT CHECK (risk_tier IN ('low','medium','high')),  -- BR-12
  return_count     INTEGER NOT NULL DEFAULT 0,
  decline_count    INTEGER NOT NULL DEFAULT 0,
  transfer_count   INTEGER NOT NULL DEFAULT 0,
  reopen_count     INTEGER NOT NULL DEFAULT 0,
  late_sync        INTEGER NOT NULL DEFAULT 0,  -- BR-22
  version          INTEGER NOT NULL DEFAULT 1,  -- baseVersion check in /sync (BR-23)
  change_seq       INTEGER NOT NULL,            -- from seq_counter, drives cursor 'z03:184467'
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL,
  closed_at        INTEGER,
  indexed_at       INTEGER                      -- set when task_directory row confirmed
);
CREATE INDEX t_ward_status_due ON tasks (ward_id, status, due_at);          -- W1 inbox, F2 list
CREATE INDEX t_mukadam_status  ON tasks (mukadam_id, status, due_at) WHERE mukadam_id IS NOT NULL;
CREATE INDEX t_dup             ON tasks (h3_r10, category_id, received_at); -- BR-01 50 m / 72 h
CREATE INDEX t_next_due        ON tasks (next_due_at) WHERE next_due_at IS NOT NULL;
CREATE INDEX t_ward_seq        ON tasks (ward_id, change_seq);              -- delta pull

CREATE TABLE task_sources (
  id                 TEXT PRIMARY KEY,
  task_id            TEXT NOT NULL REFERENCES tasks(id),
  source             TEXT NOT NULL,
  external_id        TEXT,                      -- CMS complaint no., Swachhata id, camera alert id
  source_due_at      INTEGER,
  linked_by          TEXT NOT NULL,
  linked_at          INTEGER NOT NULL,
  UNIQUE (source, external_id)
);
CREATE INDEX ts_task ON task_sources (task_id);

CREATE TABLE task_events (                      -- append-only history (W7)
  id              TEXT PRIMARY KEY,             -- UUIDv7 = opId when created offline
  task_id         TEXT NOT NULL,
  seq             INTEGER NOT NULL,             -- per task, assigned at commit
  kind            TEXT NOT NULL,                -- 'spot.report','task.acknowledge','task.start','task.submit','verify.approve',...
  from_status     TEXT,
  to_status       TEXT,
  actor_id        TEXT NOT NULL,
  actor_role      TEXT NOT NULL,
  reason_code     TEXT,
  note            TEXT,
  lat REAL, lng REAL, accuracy_m REAL,          -- evidence moments only, in shift (BR-26)
  device_created_at INTEGER,                    -- op.createdAt
  clock_offset_ms INTEGER,
  server_time     INTEGER NOT NULL,
  late_sync       INTEGER NOT NULL DEFAULT 0,   -- > 24 h after createdAt (BR-22)
  clock_jump      INTEGER NOT NULL DEFAULT 0,   -- clockOffsetMs moved > 5 min
  payload_json    TEXT CHECK (payload_json IS NULL OR json_valid(payload_json)),
  prev_hash       TEXT,
  hash            TEXT NOT NULL,                -- SHA-256 chain per task: tamper evidence
  UNIQUE (task_id, seq)
);
CREATE INDEX te_server_time ON task_events (server_time);                   -- archiving
CREATE TRIGGER te_no_update BEFORE UPDATE ON task_events
BEGIN SELECT RAISE(ABORT, 'task_events is append-only'); END;
CREATE TRIGGER te_delete_archived_only BEFORE DELETE ON task_events
WHEN OLD.server_time > (CAST(strftime('%s','now') AS INTEGER) - 90*86400) * 1000
BEGIN SELECT RAISE(ABORT, 'only events older than 90 days may be deleted, after archiving'); END;

CREATE TABLE assignments (
  id                  TEXT PRIMARY KEY,
  task_id             TEXT NOT NULL REFERENCES tasks(id),
  beat_id             TEXT NOT NULL,
  mukadam_id          TEXT,
  ssi_id              TEXT,
  assigned_by         TEXT NOT NULL,
  assigned_at         INTEGER NOT NULL,
  ack_due_at          INTEGER,                  -- 30 min into shift (A)
  response            TEXT CHECK (response IN ('acknowledged','declined')),
  responded_at        INTEGER,
  decline_reason_code TEXT,                     -- BR-09
  superseded_at       INTEGER
);
CREATE INDEX a_task ON assignments (task_id, assigned_at);

CREATE TABLE photos (
  id                 TEXT PRIMARY KEY,
  task_id            TEXT NOT NULL REFERENCES tasks(id),
  kind               TEXT NOT NULL CHECK (kind IN ('report','before','after','already_clean','decline','appeal','gvp_check')),
  evidence_state     TEXT NOT NULL DEFAULT 'attached' CHECK (evidence_state IN ('attached','unattached')),  -- BR-23 losers
  sha256             TEXT NOT NULL UNIQUE,
  dhash              TEXT NOT NULL,             -- 64-bit hex, computed on the phone
  r2_key_orig        TEXT NOT NULL,             -- orig/{zone}/{yyyy}/{mm}/{sha256}.webp
  r2_key_thumb       TEXT NOT NULL,             -- thumb/{zone}/{yyyy}/{mm}/{sha256}.webp (faces blurred)
  mime               TEXT NOT NULL CHECK (mime IN ('image/webp','image/jpeg')),
  bytes              INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 1500000),
  width INTEGER, height INTEGER,
  lat REAL NOT NULL, lng REAL NOT NULL, accuracy_m REAL,
  mock_location      INTEGER NOT NULL DEFAULT 0,  -- BR-24
  h3_r9              TEXT NOT NULL,
  distance_to_task_m REAL,                      -- after photo must be within 50 m
  captured_by        TEXT NOT NULL,
  device_created_at  INTEGER NOT NULL,
  received_at        INTEGER NOT NULL,
  uploaded_at        INTEGER,
  status             TEXT NOT NULL CHECK (status IN ('pending_upload','uploaded','checked','rejected')),
  late_sync          INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX p_task    ON photos (task_id, kind);
CREATE INDEX p_neardup ON photos (h3_r9, received_at);                      -- dHash window
CREATE INDEX p_pending ON photos (received_at) WHERE status = 'pending_upload';

CREATE TABLE photo_checks (
  photo_id          TEXT PRIMARY KEY REFERENCES photos(id),
  sha_verified      INTEGER NOT NULL,
  near_dup_photo_id TEXT,
  near_dup_bits     INTEGER,                    -- flag when <= 8 of 64 bits differ (BR-03, A)
  distance_ok       INTEGER,
  time_gap_min      REAL,
  upload_lag_s      INTEGER,
  ai_model          TEXT, ai_model_version TEXT, -- RTI-ready AI artefacts
  ai_result_json    TEXT,
  ai_cleared_p      REAL,                       -- advisory only (BR-16)
  checked_at        INTEGER NOT NULL
);

CREATE TABLE documents (                        -- PDF or image, max 10 MB, R2 docs/
  id          TEXT PRIMARY KEY,
  task_id     TEXT REFERENCES tasks(id),
  gvp_id      TEXT REFERENCES gvp(id),
  kind        TEXT NOT NULL,                    -- 'notice','deficiency','appeal_attachment',...
  mime        TEXT NOT NULL CHECK (mime IN ('application/pdf','image/webp','image/jpeg','image/png')),
  bytes       INTEGER NOT NULL CHECK (bytes BETWEEN 1 AND 10485760),
  sha256      TEXT NOT NULL,
  r2_key      TEXT NOT NULL,                    -- docs/{zone}/{yyyy}/{mm}/{sha256}.{ext}
  uploaded_by TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX d_task ON documents (task_id);

CREATE TABLE verifications (
  id                TEXT PRIMARY KEY,
  task_id           TEXT NOT NULL REFERENCES tasks(id),
  attempt_no        INTEGER NOT NULL,
  verifier_id       TEXT NOT NULL,
  verifier_role     TEXT NOT NULL,
  risk_tier         TEXT NOT NULL,
  risk_reasons_json TEXT,
  decision          TEXT NOT NULL CHECK (decision IN ('approve','return')),
  reason_code       TEXT,
  note              TEXT,
  site_visit        INTEGER NOT NULL DEFAULT 0,
  audit_sample      INTEGER NOT NULL DEFAULT 0, -- BR-14 random audit
  sod_flag          TEXT,                       -- e.g. 'reassigned_then_verified' (flag, not block)
  override_reason   TEXT,                       -- needed to approve past a hash-reuse flag
  decided_at        INTEGER NOT NULL,
  UNIQUE (task_id, attempt_no),
  CHECK (decision = 'approve' OR reason_code IS NOT NULL)                   -- BR-15
);
CREATE INDEX v_verifier ON verifications (verifier_id, decided_at);

CREATE TABLE appeals (
  id              TEXT PRIMARY KEY,
  task_id         TEXT NOT NULL REFERENCES tasks(id),
  verification_id TEXT NOT NULL UNIQUE REFERENCES verifications(id),         -- one appeal per return
  raised_by       TEXT NOT NULL,
  reason_code     TEXT NOT NULL,
  note            TEXT,
  voice_r2_key    TEXT,
  raised_at       INTEGER NOT NULL,
  reviewer_id     TEXT,                         -- must differ from verifications.verifier_id (BR-13)
  decision        TEXT CHECK (decision IN ('upheld','dismissed')),
  decision_note   TEXT,
  decided_at      INTEGER
);
CREATE INDEX ap_open ON appeals (decided_at) WHERE decided_at IS NULL;

CREATE TABLE duplicate_candidates (             -- BR-01 suggestions; never auto-merged
  id           TEXT PRIMARY KEY,
  task_a       TEXT NOT NULL REFERENCES tasks(id),
  task_b       TEXT NOT NULL REFERENCES tasks(id),
  distance_m   REAL NOT NULL,
  hours_apart  REAL NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('suggested','merged','dismissed','split')),
  primary_task TEXT,
  decided_by   TEXT,
  decided_at   INTEGER,
  undo_until   INTEGER,                         -- BR-04: split within 24 h
  UNIQUE (task_a, task_b),
  CHECK (task_a < task_b)
);
CREATE INDEX dc_open ON duplicate_candidates (status) WHERE status = 'suggested';

CREATE TABLE sla_escalations (                  -- ladder from the case study (section 3b)
  task_id      TEXT NOT NULL REFERENCES tasks(id),
  step         TEXT NOT NULL CHECK (step IN ('ack_30m','pct75','pct100','plus24h','pending7d',
                                             'pending30d','unverified8h','returned2','transferred2')),
  due_at       INTEGER NOT NULL,
  fired_at     INTEGER,
  notified_json TEXT,
  PRIMARY KEY (task_id, step)
);

CREATE TABLE notifications (                    -- Web Push log; Gujarati text
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  task_id     TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('assigned','returned','sla75','sla_breach','verify_waiting')),
  title_gu    TEXT NOT NULL,
  body_gu     TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  push_status TEXT NOT NULL DEFAULT 'queued' CHECK (push_status IN ('queued','sent','held_off_shift','failed')),
  read_at     INTEGER
);
CREATE INDEX n_user ON notifications (user_id, created_at);

CREATE TABLE cms_sync (                         -- compliance back to the CMS
  id            TEXT PRIMARY KEY,
  task_id       TEXT NOT NULL REFERENCES tasks(id),
  route         TEXT NOT NULL CHECK (route IN ('R1','R2','R3')),
  status        TEXT NOT NULL CHECK (status IN ('ready','copied','exported','acknowledged','dead_lettered')),
  payload_json  TEXT NOT NULL,
  file_r2_key   TEXT,                           -- exports/cms/{date}.csv for R2
  attempts      INTEGER NOT NULL DEFAULT 0,     -- DLQ after 10
  last_error    TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX cs_status ON cms_sync (status, created_at);

CREATE TABLE gvp_checks (
  id TEXT PRIMARY KEY, gvp_id TEXT NOT NULL REFERENCES gvp(id), check_date TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('clean','dirty','missed')), photo_id TEXT, checked_by TEXT,
  UNIQUE (gvp_id, check_date)
);

CREATE TABLE audit_log (                        -- sensitive reads and overrides (BR-28); append-only
  id          TEXT PRIMARY KEY,
  at          INTEGER NOT NULL,
  user_id     TEXT NOT NULL,
  role        TEXT NOT NULL,
  action      TEXT NOT NULL,                    -- 'photo.view_original','export.create','override.hash','roster.approve',...
  entity_type TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  reason      TEXT,
  ip_hash     TEXT
);
CREATE INDEX al_entity ON audit_log (entity_type, entity_id);
CREATE INDEX al_at ON audit_log (at);
CREATE TRIGGER al_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

CREATE TABLE task_proposals (                   -- BR-23: device changes that lost to the server
  id             TEXT PRIMARY KEY,              -- = opId
  task_id        TEXT NOT NULL,
  op_json        TEXT NOT NULL,
  base_version   INTEGER NOT NULL,
  server_version INTEGER NOT NULL,
  proposed_by    TEXT NOT NULL,
  received_at    INTEGER NOT NULL,
  resolution     TEXT NOT NULL DEFAULT 'open' CHECK (resolution IN ('open','accepted','discarded'))
);
CREATE INDEX tp_open ON task_proposals (task_id) WHERE resolution = 'open';

CREATE TABLE legal_holds (                      -- dispute: photos copied to hold/ before expiry
  id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES tasks(id), reason TEXT NOT NULL,
  placed_by TEXT NOT NULL, placed_at INTEGER NOT NULL, released_at INTEGER, copied_at INTEGER
);
CREATE INDEX lh_active ON legal_holds (task_id) WHERE released_at IS NULL;

CREATE TABLE sync_ops (                         -- same shape as central; 7 days
  op_id TEXT NOT NULL, user_id TEXT NOT NULL, request_sha256 TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('applied','duplicate','conflict','rejected')),
  result_json TEXT NOT NULL, created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, op_id)
);
CREATE INDEX so_age ON sync_ops (created_at);

CREATE TABLE ward_daily_stats (                 -- recomputed by the 5-minute cron
  ward_id TEXT NOT NULL, day TEXT NOT NULL, category_id TEXT NOT NULL,
  opened INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0,
  within_due INTEGER NOT NULL DEFAULT 0, returned INTEGER NOT NULL DEFAULT 0,
  reopened INTEGER NOT NULL DEFAULT 0, flags INTEGER NOT NULL DEFAULT 0,
  median_verify_min REAL,
  PRIMARY KEY (ward_id, day, category_id)
);

CREATE TABLE archive_manifest (
  id TEXT PRIMARY KEY, table_name TEXT NOT NULL, cutoff INTEGER NOT NULL,
  first_id TEXT NOT NULL, last_id TEXT NOT NULL, row_count INTEGER NOT NULL,
  r2_key TEXT NOT NULL, sha256 TEXT NOT NULL, created_at INTEGER NOT NULL, purged_at INTEGER
);
```

**Patterns every handler follows (D).**

The change sequence comes first in every write batch: `UPDATE seq_counter SET value = value + 1 WHERE name = 'change'`. The same batch then sets `tasks.change_seq = (SELECT value FROM seq_counter WHERE name='change')`. A zone database runs one batch at a time, so sequence order is commit order. That avoids the classic race where a timestamp cursor skips a slower concurrent write.

Event `seq` is assigned inside the insert: `(SELECT COALESCE(MAX(seq),0)+1 FROM task_events WHERE task_id = ?)`.

The BR-01 duplicate search computes the 7 H3 resolution-10 cells in the Worker: the task's cell plus its neighbour ring. A resolution-10 cell is about 66 m from centre to edge, with a 75.9 m edge length ([H3 resolution table](https://h3geo.org/docs/core-library/restable/)) (V). The search runs `WHERE h3_r10 IN (7 cells) AND category_id = ? AND received_at > now − 72 h`. The Worker then keeps candidates within 50 m by haversine distance and drops closed statuses. It typically reads tens of rows, not a scan.

Near-duplicate photos (BR-03) are checked by reading `dhash` values from `p_neardup` for the same resolution-9 cell over recent days. The consumer computes Hamming distance in the Worker, because SQLite has no popcount.

Every list endpoint uses keyset pagination on `(change_seq)` or `(due_at, id)`, never `OFFSET`. IN-lists are chunked under D1's 100 bound parameters.

Rows read are cheap ($0.001 per million), but a full scan of a 2 GB zone database is slow and blocks the database's single thread. CI therefore asserts `meta.rows_read` budgets per query, which D1 returns on every query ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)) (V).

FTS5 is not used, because "a database that contains" a virtual table cannot be exported ([D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/)) (V).

Read replication stays off. It would copy staff data to replicas in North America, Europe and Oceania, and all users are in one region ([D1 read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/)) (V).

Zone transfers run as a short operation. The task and its rows are inserted into the target zone with the same IDs. The source row then becomes `Transferred` with `transferred_to` set, and `task_directory.zone_id` is updated.

### Archiving flow to R2

```mermaid
flowchart TD
  A["01:00 IST cron starts WF_ARCHIVE"] --> B["step per zone: SELECT task_events<br/>WHERE server_time < now-90d ORDER BY id LIMIT 5000"]
  B --> C["gzip NDJSON to backups/archive/zone-03/task_events/yyyy/mm/dd/part-0001.ndjson.gz"]
  C --> D["HEAD object, compare row count and SHA-256<br/>insert archive_manifest"]
  D --> E["DELETE archived ids in chunks of 1,000<br/>trigger blocks anything newer than 90 days"]
  E --> F{"more rows?"}
  F -->|yes| B
  F -->|no| G["closed tasks older than 13 months, no active legal hold:<br/>one JSON document per task with sources, assignments, photo metadata, verdicts"]
  G --> H["write backups/archive/zone-03/tasks/yyyy/mm/part-n.ndjson.gz<br/>set task_directory.archive_key, delete zone rows"]
  H --> I["legal holds: CopyObject orig/ to hold/ for disputed tasks"]
  I --> J["export security_log older than 1 day to logs/security/;<br/>purge rows older than 30 days; purge sync_ops older than 7 days"]
  J --> K["incremental backup of changed rows to backups/d1/{db}/{date}/"]
```

Events stay hot for 90 days. Tasks and photo metadata stay hot for 13 months, so a full year plus the appeal window remains queryable. Archived tasks are retrieved for RTI or appeals through `task_directory.archive_key`, without scanning R2. Each Workflow step stays under the 1 MiB step-result limit by returning only counts and keys ([Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/)) (V). Deletes count as rows written. At medium load, purging archived events adds roughly 15M rows written a month. That could take the medium total past the 50M included, which would cost about $4 a month at most (E). This sensitivity sits within the rounding of Section 14, and the published totals are unchanged.

## 8. API design and endpoints: one batched sync call for the field, REST for supervisors

### Conventions (D)

The API is REST + JSON under `/api/v1`. OpenAPI is generated from the Zod schemas with `hono-openapi`. The first-party client uses Hono's typed RPC (`hc<AppType>`), split into per-area sub-clients. The split keeps the IDE responsive as routes grow, as the Hono docs advise ([Hono RPC](https://hono.dev/docs/guides/rpc)) (V).

Every POST carries an `Idempotency-Key`, a UUIDv7. The IETF draft for that header is still a draft (version 09, 21 Nov 2026). It says a key "MUST NOT be reused" with a different payload. It specifies 409 for a retry that arrives while the original is still processing, 422 for a reused key with a different payload, and 400 for a missing key ([IETF draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/)) (V). Safai Setu follows those codes and keeps keys for 7 days.

Supervisor writes send `If-Match: "<version>"` and get 409 if the task has moved on. Lists use keyset cursors and `ETag`/`If-None-Match`. Errors are RFC 9457 problem details (`application/problem+json`) with a Gujarati message key that the client resolves through Lingui:

```json
{
  "type": "https://safai-setu/errors/photo-reused",
  "title": "Photo already used",
  "status": 409,
  "code": "err.photo.reused",
  "detail": "This photo matches evidence on task 03-2612-000118.",
  "instance": "/api/v1/sync#0194f3b2-7c1e-7a10-9a2b-3c4d5e6f7a8b",
  "requestId": "8f1c0c2e7d3a41b2"
}
```

| Status | When | Client behaviour |
|---|---|---|
| 400 | Zod validation failed; missing `Idempotency-Key` | Show field errors; never retry |
| 401 | Session expired, or the 7-day passkey re-check is due | Passkey prompt, then resume the outbox |
| 403 | Out of scope, separation of duty (`err.sod.*`), device blocked, IT admin opening task content | Show the reason; never retry |
| 409 | Version conflict on a supervisor write; key still in flight | Refetch and show the newer state |
| 413 | Photo over the 1.5 MB schema cap, or document over 10 MB | Re-encode or reject |
| 422 | Idempotency key reused with a different body | Flag the outbox item for support |
| 426 | Client older than the minimum supported version | Force service-worker update |
| 429 | `RL_USER`, zone rule or `RateGate` limit | Wait for `Retry-After` |
| 503 | D1 "overloaded" (error 7429) ([D1 debug](https://developers.cloudflare.com/d1/observability/debug-d1/)) or a downstream outage | Back off with jitter; the outbox keeps the work |

### Endpoint table

Roles use the RBAC names in Section 9. "Scoped" means the row must fall inside the caller's beat, ward, zone or city assignment.

| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/phone-number/send-otp` | Public, with Turnstile + `RateGate` | Enrollment or recovery OTP to the roster mobile (Better Auth route) |
| POST | `/api/auth/phone-number/verify` | Public | Verify OTP; create session (Better Auth route) |
| POST | `/api/auth/passkey/*` | Authenticated / public for assertion | Register a passkey; daily passkey login (Better Auth plugin routes) |
| POST | `/api/auth/sign-out` | Any | End session |
| POST | `/api/v1/devices/activate` | Field roles after OTP | Bind this phone; one active device per user |
| POST | `/api/v1/devices/{id}/block` | SSI, SI, Chief SI/DyHO, IT admin | Lost phone: `/sync` refuses the device at once |
| POST | `/api/v1/recovery` · `/api/v1/recovery/{id}/approve` | User after OTP · SSI | Lost-phone recovery needs OTP plus SSI approval |
| POST | `/api/v1/auth/reverify` | Officers | Passkey step-up before bulk export or role changes |
| GET | `/api/v1/me` | Any | Profile, roles, scopes, shift window, feature flags |
| GET | `/api/v1/masters` | Any | Categories, reason codes, beats, SLA defaults (ETag; Cache API) |
| POST | `/api/v1/sync` | Mukadam, SSI, SI, contractor | Batched field ops + scoped delta pull (below) |
| GET | `/api/v1/tasks` | Scoped (not IT admin) | Inbox and lists, filtered by `ward`, `status`, `due`, `source` |
| GET | `/api/v1/tasks/{id}` · `/history` | Scoped (not IT admin) | Task detail; append-only history, with PDF export for RTI or appeal (W7) |
| POST | `/api/v1/tasks` | SI, Chief SI/DyHO, command centre | Create from web: CMS number import (R1), CCTV alert |
| POST | `/api/v1/tasks/{id}/triage` | SI, Chief SI/DyHO | Priority, category, deadline; may **file** or **transfer** with reason code and photo |
| POST | `/api/v1/tasks/{id}/assign` | SSI (own beats), SI, Chief SI/DyHO | Hand down to a beat; Mukadam notified |
| POST | `/api/v1/tasks/{id}/merge` | SI, Chief SI/DyHO | Merge a BR-01 pair; keeps every source ID and the strictest deadline (BR-02) |
| POST | `/api/v1/tasks/{id}/split` | SI, Chief SI/DyHO | Undo a merge within 24 h (BR-04) |
| POST | `/api/v1/tasks/{id}/verify` | SSI (low risk), SI, Chief SI/DyHO | `approve` or `return` with reason (BR-12, BR-13, BR-15) |
| POST | `/api/v1/tasks/{id}/reopen` | Vigilance; also CMS inbound | Reopen; vigilance cannot close |
| POST | `/api/v1/appeals/{id}/decide` | Second reviewer: SI (not the original verifier), Chief SI/DyHO | Uphold or dismiss |
| GET | `/api/v1/queues/verification` | SSI, SI, Chief SI/DyHO | W3 queue sorted by risk and age |
| GET | `/api/v1/duplicates` | SI, Chief SI/DyHO | W4 candidate pairs |
| GET | `/api/v1/photos/{id}?v=thumb\|orig` | Scoped; `orig` needs a reason and is logged (BR-28) | Stream from R2 with `Cache-Control: private, immutable` |
| POST | `/api/v1/uploads` · `/uploads/{id}/complete` | Any writer | Presigned PUT for documents (PDF or image, 10 MB, `docs/`; P2 voice notes). `complete` HEADs the object and checks its size and checksum |
| GET, POST | `/api/v1/gvp` · `/api/v1/gvp/{id}/checks` | SI, Chief SI/DyHO (SSI proposes) | Hotspot register and daily checks (W5, BR-32) |
| GET, POST | `/api/v1/roster` · `/roster/proposals` · `/roster/proposals/{id}/decide` | SI proposes; Chief SI/DyHO approves | Beat ownership, effective-dated (W6, BR-30) |
| GET | `/api/v1/dashboards/{level}/{id}` | Scoped | KV snapshot (`snap:zone:03`), 60 s cache |
| POST | `/api/v1/exports` | SI (ward), Chief SI/DyHO (zone), HQ, vigilance (city), after re-verify | CSV to `exports/`, returned as a short-lived presigned GET; logged |
| GET | `/api/v1/audit` | SI (own ward) … HQ (city), vigilance; IT admin (metadata only) | Audit trail views |
| POST | `/api/v1/vigilance/samples` | Vigilance | Draw a sample outside the line of command (BR-14) |
| POST | `/api/v1/corporator/requests` | Corporator | "Request update" note to the SI, 48 h reply target (BR-31) |
| POST, DELETE | `/api/v1/push/subscriptions` | Any | Web Push subscription for this device |
| GET | `/api/v1/realtime/ticket` | Any | 60-second HMAC ticket for the WebSocket |
| GET (Upgrade) | `/api/v1/realtime?ticket=` | Any | WebSocket to `ZoneHub` `zone-NN` or `city` |
| POST | `/api/v1/cms/inbound` | SMC CMS (HMAC-signed) | New complaints and citizen reopenings |
| GET | `/api/v1/cms/export/{date}` | SMC CMS / ISD (HMAC) | Nightly compliance file (route R2) |
| POST | `/api/v1/tasks/{id}/cms-copied` | SI | Route R1 acknowledgement after copying compliance into the CMS; Verified → Closed |
| GET, PUT | `/api/v1/admin/categories` · `/reason-codes` · `/sla-rules` | IT admin edits; HQ approves | Screen WA configuration |
| POST | `/api/v1/admin/users/import` | IT admin | Roster CSV import (employee no., mobile, role, scope) |
| POST | `/api/v1/admin/dlq/{queue}/replay` | IT admin | Replay dead-lettered `Q_CMS` or `Q_PUSH` messages |
| GET | `/api/v1/tiles/surat.pmtiles` | Any (HTTP Range) | Basemap from R2 via the Worker |
| GET | `/api/v1/health` | Public | Uptime probe |

### The `/sync` protocol

Field phones never call the task REST endpoints. They send their outbox in one `POST /api/v1/sync` and receive the scoped changes in the same round trip. That single call explains most of the 55 → 40 requests-per-user saving in the optimised cost model (Section 15).

**Request.**

```json
{
  "deviceId": "0194f2aa-1b2c-7d3e-8f40-5a6b7c8d9e0f",
  "cursor": "z03:184467",
  "clockOffsetMs": -1840,
  "ops": [
    {
      "opId": "0194f3b2-7c1e-7a10-9a2b-3c4d5e6f7a8b",
      "kind": "task.start",
      "taskId": "0194e9c0-55aa-7b21-8c3d-1e2f3a4b5c6d",
      "baseVersion": 4,
      "createdAt": "2026-12-24T07:41:03.120+05:30",
      "payload": {
        "lat": 21.1959, "lng": 72.8302, "accuracyM": 12, "mock": false,
        "photo": { "photoId": "0194f3b2-7c1f-7a11-9a2b-3c4d5e6f7a8c", "kind": "before",
                   "sha256": "9f2c…e41a", "bytes": 121880, "mime": "image/webp", "dhash": "c3a1f0e07c3e1f0f",
                   "w": 1280, "h": 960, "thumbSha256": "71be…09d2", "thumbBytes": 14210 }
      }
    }
  ]
}
```

**Response.**

```json
{
  "results": [
    { "opId": "0194f3b2-7c1e-7a10-9a2b-3c4d5e6f7a8b", "status": "applied", "version": 5 }
  ],
  "uploads": [
    { "photoId": "0194f3b2-7c1f-7a11-9a2b-3c4d5e6f7a8c",
      "orig":  { "url": "https://<ACCOUNT_ID>.r2.cloudflarestorage.com/ss-media/orig/03/2026/12/9f2c…e41a.webp?X-Amz-…", "headers": { "content-type": "image/webp", "content-length": "121880", "x-amz-checksum-sha256": "<base64>" } },
      "thumb": { "url": "https://<ACCOUNT_ID>.r2.cloudflarestorage.com/ss-media/thumb/03/2026/12/9f2c…e41a.webp?X-Amz-…", "headers": { "content-type": "image/webp", "content-length": "14210" } },
      "expiresAt": "2026-12-24T07:51:05Z" }
  ],
  "changes": {
    "tasks": [ { "id": "0194e9c0-…", "status": "InProgress", "version": 5, "dueAt": "…", "…": "…" } ],
    "tombstones": [ { "id": "0194d1…", "reason": "Merged", "into": "0194c7…" } ]
  },
  "cursor": "z03:184472"
}
```

`results` and `cursor` are always present. `changes` holds at most 200 scoped rows per page. When a page is full, the phone calls again at once with the new cursor and no ops. `uploads` appears only when the device has photos still waiting for bytes. It re-issues fresh 10-minute links on every sync, so an expired link never strands evidence.

**Op kinds (D).**

| `kind` | Transition | Required payload |
|---|---|---|
| `spot.report` | creates a task in `New` (staff source) | `taskId` minted on the phone; category, severity, lat/lng/accuracy, ≥ 1 report photo; optional 30-second voice note key |
| `task.acknowledge` | Assigned → Acknowledged | none beyond `baseVersion` |
| `task.decline` | Assigned → Assigned (re-routed by BR-09) | decline reason code; photo for "already clean" (BR-11) |
| `task.start` | Acknowledged → InProgress | before photo, lat/lng/accuracy |
| `task.submit` | InProgress → Submitted → UnderVerification | after photo; server checks distance to the task point ≤ 50 m |
| `task.appeal` | Returned → Appeal | reason code, note or voice note |

**Server algorithm for each op (D).**

1. **Device gate.** If `devices.blocked_at` is set for `deviceId`, the whole call returns 403 `err.device.blocked`. This is one primary-key read on `ss-central`. It makes lost-phone blocking immediate even though the session cookie cache lags by up to 5 minutes.
2. **Idempotency.** Look up `sync_ops(user_id, opId)` in the zone database. Same request hash: return the stored result with status `duplicate`. Different hash: return `rejected` with `err.idempotency.mismatch`. Keys live 7 days. Entity IDs minted on the phone (task, event, photo) and the unique `sha256` give a second, permanent dedupe layer for phones that stay offline longer.
3. **Transition check.** Validate with Zod. Then check the transition against `task-machine.ts` and the actor's assignment.
4. **Conflict rule, BR-23 (the server wins).** If `tasks.version > baseVersion` and the op is no longer legal from the server state, the op is not applied. For example, an offline `task.start` loses to an assignment that was reassigned to another beat in the meantime. The op is stored in `task_proposals`, its photos are kept as `evidence_state = 'unattached'`, and the result is `conflict` with the server's `version`. The phone drops its local state, shows "supervisor changed this task", and the supervisor can attach the evidence from W7. If the op is still legal, for example because only a remark changed, it applies normally. Remarks use last-write-wins.
5. **Time integrity, BR-22.** If server time minus `createdAt` is more than 24 h, the event and photos get `late_sync = 1` and the risk tier rises. Late ops are never rejected. If `clockOffsetMs` has moved by more than 5 minutes since the device's previous sync, `clock_jump = 1` is set, because that suggests a manual clock change.
6. **Photo rules.** Reserve `sha256` in `ss-central.photo_hash_index`. If it already exists, return `rejected` with `err.photo.reused` (BR-03). The task cannot move past `UnderVerification` until both photos reach `checked` (BR-25).
7. **Commit.** One zone `batch()` holds the `seq_counter` bump, the business rows, the events, `sync_ops` and `photos` rows. After commit: `ZoneHub` broadcast, `Q_PUSH` for the next person in the chain, and an `EVENTS` data point, all in `waitUntil`.
8. **Delta.** `SELECT … FROM tasks WHERE ward_id IN (scope) AND change_seq > ? ORDER BY change_seq LIMIT 200` on index `t_ward_seq`, plus tombstones for Merged, Filed and Transferred tasks.

**Phone-side caps (D).** A sync carries at most 50 ops and 20 photo registrations. The outbox is capped at **300 MB** and warns at 80%. When it is full, new photos are blocked until the phone syncs.

### Presigned upload flow

The flow has five steps (D):

1. On capture, the phone computes the SHA-256 of the original and of the thumbnail with `crypto.subtle.digest`. It stores the bytes in Dexie keyed by hash.
2. The `/sync` op registers the photo metadata first, so verification is never blocked by bytes still in transit (BR-25).
3. The Worker signs two PUT URLs with `aws4fetch`, valid for 10 minutes. The signed headers are `content-type`, `content-length` and `x-amz-checksum-sha256`, which bind each URL to the exact file. The keys are `orig/{zone}/{yyyy}/{mm}/{sha256}.webp` and the same path under `thumb/`. Phase 0 confirms that R2 honours the signed checksum header. The consumer's re-hash is the backstop either way.
4. The phone PUTs straight to the S3 endpoint. R2's limit of 1 write per second per key is irrelevant, because each key is unique ([R2 limits](https://developers.cloudflare.com/r2/platform/limits/)) (V).
5. The object-create event on `orig/` puts one message on `Q_PHOTO`. The consumer verifies the hash, size and type, runs the checks and the AI hint, then sets `photos.status = 'checked'`.

Reads go through `GET /api/v1/photos/{id}` rather than a public bucket. Originals are personal data with scoped, logged access, and only custom domains, not presigned URLs, get CDN caching ([R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)) (V). Each read costs one Worker request. The content-addressed key lets the browser cache the response as `private, immutable`, so each device fetches a photo once.

## 9. Authentication, sessions and RBAC: passkeys every day, OTP only to get in

### Sign-in and session policy

| Item | Rule (D unless labelled) |
|---|---|
| Roster | IT admin imports employee number, mobile, role and scope from SMC's HR roster. Self sign-up is disabled. The number matches the CMS back-office ID |
| Enrollment | F1: employee number + Turnstile → OTP to the roster mobile (6 digits, 300 s, 3 attempts by Better Auth default) ([phone number plugin](https://better-auth.com/docs/plugins/phone-number)) (V) → device activation → passkey registration |
| OTP delivery | MSG91 SMS on a DLT-registered template. Sender entity, header and template must be registered under TRAI's TCCCPR-2018, or messages are dropped ([TRAI](https://trai.gov.in/advice-to-senders)) (V). WhatsApp authentication template as fallback. `sendOTP` is not awaited and runs in `waitUntil` |
| OTP limits | `RateGate` Durable Object keyed by an HMAC of the number: **3 sends per number per hour, 10 per day**. The Workers rate-limit binding is "eventually consistent" and counts per location, so it cannot enforce an exact OTP quota ([rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)) (V) |
| Daily login | Passkey (WebAuthn) on Android 9+; supported baseline Android 10+ |
| No passwords | Better Auth's default scrypt measured 79–115 ms CPU per hash (E, own benchmark), against a 10 ms CPU limit on Workers Free ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)) (V). Passwords also add phishing risk and support load |
| Cookie | `__Host-ss_session`: `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain` |
| Field phones | 30-day sliding session; passkey re-check every 7 days |
| Officers | 12-hour session plus a 30-minute idle timeout, enforced in the session middleware from the session's last-activity time |
| Cookie cache | Better Auth `cookieCache` (compact HMAC), `maxAge` 5 minutes: the server checks "session validity from the cookie itself instead of hitting the database each time" ([session management](https://better-auth.com/docs/concepts/session-management)) (V). Revocation therefore takes effect within 5 minutes |
| Lost phone | SSI or SI blocks the device ID. `/sync` refuses it immediately. Recovery needs a fresh OTP **plus** SSI approval (`recovery_requests`) |
| Step-up | Officers re-verify with a passkey before bulk export or any role change |
| IP for limits | `advanced.ipAddress.ipAddressHeaders: ["cf-connecting-ip"]`. Otherwise Better Auth's rate limiting "falls back to one shared bucket per path" ([Better Auth on Cloudflare](https://better-auth.com/docs/guides/cloudflare.md)) (V) |
| WebSocket auth | `/api/v1/realtime/ticket` returns a 60-second HMAC ticket. The Worker verifies it without touching D1 and forwards the upgrade to `ZoneHub` |
| Officer SSO | NIC Parichay SSO is a P3 option. CERT-In 5.22 expects government users to log in through it ([CERT-In guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf)) (V) |

Better Auth sessions have a single default lifetime. The field-versus-officer split is implemented with a session-create hook, which sets `expiresAt` from `staff.session_class`, and the idle check in middleware. Better Auth's organization plugin is not used, because its org and team model does not map onto zone → ward → beat. The `admin` plugin provides bans.

### RBAC model

Scope comes from `role_assignments(user_id, role, scope_type ∈ {beat, ward, zone, city}, scope_id, valid_from, valid_to)` (D). At session creation, the Worker expands each assignment into the set of wards the user can see: beat → its ward, filtered to the beat; ward; zone → all its wards; city → all. It stores the compact result in the cookie cache. Every query appends `ward_id IN (…)`, or `beat_id IN (…)` for Mukadams. A Chief SI's cluster is expressed as several ward assignments. A corporator holds a `ward` assignment on an election ward (`EW-nn`) and reads aggregates only. A contractor holds a `zone` assignment, and queries add `contractor_id = ?`. Users never edit their own assignments. Field-role assignments need Chief SI or DyHO approval (BR-30).

| Action | Mukadam | SSI | SI | Chief SI / DyHO | HQ | Command centre | Contractor | Corporator | Vigilance | IT admin |
|---|---|---|---|---|---|---|---|---|---|---|
| Create spot report | ✓ | ✓ | ✓ | ✓ | — | ✓ (CCTV alert) | — | — | — | — |
| View tasks | Own beat | Beats | Ward | Wards / zone | City aggregates | City alerts | Own contract | Election-ward aggregates | City, read-only | — (counts only) |
| Acknowledge / decline | ✓ | ✓ | — | — | — | — | ✓ (route-miss) | — | — | — |
| Capture before / after photos | ✓ | ✓ | ✓ | ✓ | — | — | ✓ (own deficiency) | — | — | — |
| Triage, file, transfer | — | — | ✓ | ✓ | — | — | — | — | — | — |
| Assign / reassign | — | ✓ (own beats) | ✓ | ✓ | — | — | — | — | — | — |
| Merge / split duplicates | — | — | ✓ | ✓ | — | — | — | — | — | — |
| Verify (approve / return) | — | ✓ (low risk) | ✓ | ✓ | — | — | — | — | — | — |
| Decide appeal (second reviewer) | — | — | ✓ (not own verdict) | ✓ | — | — | — | — | — | — |
| Raise appeal | ✓ | ✓ | ✓ | — | — | — | ✓ | — | — | — |
| Reopen a task | — | — | ✓ | ✓ | — | — | — | — | ✓ (cannot close) | — |
| Propose / approve roster | — | — | Propose | Approve | View | — | — | — | — | Technical edit |
| Configure categories, SLA, reason codes | — | — | — | Propose | Approve | — | — | — | — | Edit |
| View blurred thumbnails | Own | Beats | Ward | Zone | City | Own alerts | Own | Election ward | City | — |
| View original photos (logged) | Own | Beats | Ward | Zone | By reason | Own alerts | Own | — | By case | **Never** |
| Export CSV (logged, step-up) | — | — | Ward | Zone | City | — | Own | — | City | — |
| View audit log | — | — | Own ward | Zone | City | — | — | — | City | Metadata |
| Manage users, devices, DLQ replay | — | Block device | Block device | Block device | — | — | — | — | — | ✓ |
| Request update (note to SI) | — | — | — | — | — | — | — | ✓ | — | — |

### Separation of duty, BR-13, enforced in SQL

The rule has five parts (D):

- The person who closed the task, or uploaded its after photo, never verifies it.
- Contractor closures are verified only by SMC staff.
- An appeal reviewer is never the original verifier.
- A supervisor who reassigned a task and then verifies it is **flagged** (`sod_flag`), not blocked.
- Vigilance samples tasks outside the line of command and can reopen a task, but never close one.

The guard lives inside the same batch as the state change. A violation therefore changes nothing:

```sql
-- statement 1 of the verify batch: inserts 0 rows if separation of duty is violated
INSERT INTO verifications (id, task_id, attempt_no, verifier_id, verifier_role, risk_tier,
                           decision, reason_code, note, decided_at, sod_flag)
SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
       CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE task_id = ?2 AND assigned_by = ?4)
            THEN 'reassigned_then_verified' END
WHERE NOT EXISTS (SELECT 1 FROM task_events WHERE task_id = ?2 AND actor_id = ?4
                  AND kind IN ('task.start','task.submit'))
  AND NOT EXISTS (SELECT 1 FROM photos WHERE task_id = ?2 AND kind = 'after' AND captured_by = ?4)
  AND NOT EXISTS (SELECT 1 FROM tasks WHERE id = ?2 AND contractor_id IS NOT NULL AND ?11 = 0); -- ?11 = verifier is SMC staff
-- statement 2: only moves the task if statement 1 inserted the verdict
UPDATE tasks SET status = CASE ?7 WHEN 'approve' THEN 'Verified' ELSE 'Returned' END,
                 version = version + 1, updated_at = ?10,
                 change_seq = (SELECT value FROM seq_counter WHERE name = 'change')
WHERE id = ?2 AND status = 'UnderVerification' AND version = ?12
  AND EXISTS (SELECT 1 FROM verifications WHERE id = ?1);
```

The handler reads `meta.changes` of statement 1. If it is zero, the handler returns 403 `err.sod.self_verify`. The IT admin role is denied every task-content and photo route in middleware, whatever its scope. Administration and evidence stay with different people.

## 10. Security, encryption, privacy, rate limiting and abuse prevention

### Controls by threat

| Threat | Control (D, with V sources) |
|---|---|
| Volumetric attack | Free-zone unmetered DDoS and the Free Managed Ruleset ([plans](https://www.cloudflare.com/plans/network-cdn.md)) (V) |
| Login and OTP abuse (SMS cost, harassment) | Turnstile on OTP and enrollment. `RateGate` exact limits (3/hour, 10/day per number). The single Free rate-limit rule on `/api/auth/*`: by IP, 10-second period ([rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)) (V). Its threshold is set high because carrier-grade NAT puts many phones behind one IP |
| Per-user floods, compromised session | `RL_USER` 120 requests per 60 s per user; `/sync` capped at 50 ops |
| Bot challenges breaking the PWA | Bot Fight Mode off on the API zone, because it "cannot be bypassed" by rules ([Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/)) (V) |
| Unwanted paths | Five WAF custom rules: `/admin*` only via Access; allowed methods only; `/api/v1/cms/*` only from SMC ISD egress IPs; managed challenge on `/api/auth/*` from outside India (A); maintenance switch ([custom rules](https://developers.cloudflare.com/waf/custom-rules/)) (V) |
| CSRF | `SameSite=Lax` cookie, `Origin` check and a required `X-SS-Client` header on every state-changing request |
| XSS and injection | Strict CSP: `script-src 'self'`; `connect-src` limited to self, the R2 S3 endpoint and `challenges.cloudflare.com`. Turnstile also needs that origin and fails under a strict CSP that omits it ([Turnstile mobile](https://developers.cloudflare.com/turnstile/get-started/mobile-implementation/)) (V). Hono `secureHeaders`; Drizzle parameterised SQL; Zod on every input |
| Fake evidence | In-app camera only. Exact hash reuse blocked city-wide (BR-03). dHash near-duplicates flagged. After photo must be within 50 m of the task point. Weak accuracy or a mock-location flag triggers review (BR-24). Time-gap, upload-lag, late-sync and clock-jump flags. Risk-tiered verification and random audits (BR-12, BR-14) |
| Self-certification | BR-13 SQL guard; appeal by a second reviewer; vigilance sampling |
| Denial-of-wallet | Rate limit on the AI Gateway; `max_concurrency` on Queue consumers; `limits.cpu_ms` capped; validate in the Worker before calling a Durable Object, because both "are billed based on the number of requests" ([DO WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)) (V) |
| Admin takeover | Admin console behind Zero Trust Access (Free up to 50 users); IT admin cannot read task content; step-up for role changes |
| Insider snooping | Original photo views require a reason and are logged (BR-28). Individual performance is need-to-know (BR-29). Team metrics by default |

**Limits of a PWA.** Mock-location and app-integrity signals (Play Integrity) and SSL pinning need native code. CERT-In 6.2.2 asks for SSL pinning in mobile apps ([CERT-In guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf)) (V). The PWA therefore records this as a known deviation and relies on server-side plausibility checks. The P2 gate decides whether a Trusted Web Activity or native wrapper is needed for these signals.

### Encryption and secrets

All traffic is TLS at the Cloudflare edge, with HSTS. The research did not verify Cloudflare's at-rest encryption statements for D1 and R2. The team must confirm them from Cloudflare's security documentation and data processing addendum before the CERT-In audit, and must not rely on them alone. Three controls are application-level (D).

**Archive files are encrypted.** Each archive part in `backups/archive/` is AES-256-GCM encrypted with WebCrypto before it is written, using a key held as a Worker secret. A leaked R2 token then exposes no history.

**Data on the phone is encrypted.** CERT-In 6.2.4 asks for no plaintext user data on the device. The outbox payloads and photo blobs in IndexedDB are encrypted with a non-extractable AES-GCM `CryptoKey`, and the data is wiped on sign-out or device block. This protects against casual extraction, not against a rooted phone.

**Secrets stay out of the repo and the logs.** The five Worker secrets live in Wrangler secrets. The R2 S3 key pair is scoped to `ss-media` object read/write only. IPs in application tables are stored as keyed hashes. The exceptions are Better Auth's `session.ipAddress`, which is deleted with the session, and the restricted 180-day request logs that incident response needs.

### Privacy: track tasks, not people

The case study's privacy rules become technical controls.

**Location.** Location is captured only at evidence moments (report, start, before photo, after photo, closure) and only in a rostered shift. There is no background tracking and no breadcrumb table (BR-26).

**Photos.** The camera screen tells staff to "frame the garbage, avoid faces". Faces are blurred in thumbnails on the phone with MediaPipe Tasks Vision (WASM) before upload. This must be validated in Phase 0 for recall on Surat street scenes and for speed on a 2 GB phone. The fallback is a manual blur brush in F4 and W3. Originals stay in scope and every view is logged. Corporators, dashboards and exports use only blurred thumbnails. Canvas re-encoding drops the source EXIF, which removes device metadata. Authoritative time and place are app fields plus server receipt time.

**Retention.** R2 lifecycle rules delete `orig/` after 365 days, `thumb/` after 1,095 days, `logs/requests/` after 180 days and `logs/security/` after 365 days. Rules can expire objects after N days, and deletion usually happens within 24 h ([R2 lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)) (V). Disputed tasks are copied to `hold/` before expiry and released by the job that closes the dispute.

**DPDP.** The DPDP Rules were notified on 14 Nov 2025, with an 18-month phase-in ([PIB explainer](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)) (V). Most substantive duties apply from 13 May 2027 ([DSCI brief](https://www.dsci.in/files/content/knowledge-centre/2025/Insight-Brief-on-DPDP-Rules.pdf)) (V, secondary). Penalties reach ₹250 crore for failing to keep reasonable security safeguards (PIB, V). The design builds to the full Act now. F8 shows a Gujarati data notice, staff can see the data used about them, and every rejection has an appeal.

### Compliance gap and the exit path

| Requirement | Source (V) | Cloudflare-native status | Response (D) |
|---|---|---|---|
| Host only in a government data centre or with a MeitY-empanelled CSP (5.1) | [CERT-In guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf); Cloudflare absent from the [MeitY CSP list](https://www.meity.gov.in/static/uploads/2026/07/67d60a5d921f8ee21b41a4aba21d1695.pdf) | **Not met** | Written acceptance from SMC's CISO/ISD for the pilot, or the exit path from day one |
| Applicability of the 2023 guidelines | Issued for central ministries and their bodies; a "baseline within Central government organisations" (same PDF) | A municipal corporation is formally outside the list, but states and smart-city SPVs adopt it | Treat as binding in practice |
| ICT logs for 180 days "within the Indian jurisdiction" | [CERT-In Smart City guidelines](https://www.cert-in.org.in/PDF/Guidelines_for_Smart_City_Infrastructure.pdf) | Retention met in R2; jurisdiction not | Nightly copy of `logs/` to an India-hosted S3-compatible bucket |
| Data stays in India for empanelled cloud services | "No data, whether in the form of backups or otherwise should be transmitted outside" India ([MeitY application document](https://www.meity.gov.in/static/uploads/2026/07/c3cbbbbe793deb83de3b3d7151aa94c3.pdf)) | **Not met**: no India jurisdiction; `apac` is a hint | Exit path |
| Processing in India | Regional Services (India) uses only Indian data centres to decrypt and process HTTPS traffic; Enterprise-only ([DLS region support](https://developers.cloudflare.com/data-localization/region-support/)) | Not on this plan; Free and Pro traffic is seen routed via Europe and Singapore | Enterprise quote if mandated |
| AI processing location | Workers AI "✘ Not compatible" with Regional Services ([DLS compatibility](https://developers.cloudflare.com/data-localization/compatibility/)); no training on inputs, zero retention for standard inference ([Workers AI data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/)) | Cannot be pinned to India | Advisory only, behind a feature flag; SMC approval before real photos are sent |
| Audit before hosting, annually and after major changes (5.2, 5.19) | CERT-In guidelines | Achievable | CERT-In-empanelled VAPT, ₹1–3 lakh a year (vendor quotes) |
| Incident report within 6 hours | CERT-In guidelines | Process duty | Runbook in Section 17 |
| NIC NTP (5.9) and NIC DNS (5.8) | CERT-In guidelines | Not configurable on serverless | Documented deviation |
| DPDP cross-border transfer | Rule 15 is permissive; no Section 16 restriction found ([Mondaq](https://www.mondaq.com/india/data-protection/1708164/digital-personal-data-protection-rules-2025-notified)) | Allowed today (secondary sources) | Re-check before 13 May 2027 |
| Gujarat GSDC circular (2016) | Snippet only; link now returns 404; applicability to municipal corporations unconfirmed ([GIL GR](https://gil.gujarat.gov.in/Media/GRDocument/gr_dated_02052016-8.pdf)) | Unknown | Ask DST/GIL in Phase 0 |

**The exit path has two tiers, and the code is written for both (D).**

**Tier 1: data in India, compute at the edge.** The system of record moves to Postgres on a MeitY-empanelled CSP with an Indian data centre. Candidates include AWS (Mumbai, Hyderabad), Google Cloud (Mumbai, Noida), Jio (including Jamnagar IDCs in Gujarat), BSNL (Ahmedabad, the only empanelled data centre in Gujarat), Yotta, ESDS, CtrlS and E2E ([MeitY CSP list](https://www.meity.gov.in/static/uploads/2026/07/67d60a5d921f8ee21b41a4aba21d1695.pdf)) (V). The Worker reaches it through Hyperdrive, which is unlimited on Paid with pooling included, and opens up to about 1,500 origin connections ([Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/); [Hyperdrive limits](https://developers.cloudflare.com/hyperdrive/platform/limits/)) (V). Photos move to the same CSP's S3-compatible object store; the `aws4fetch` presign code is unchanged. Logs are copied there too. Cloudflare keeps DNS, DDoS, WAF, static assets, the Worker API and `ZoneHub`. The residual gap is that Workers on a Free or Pro zone can still process requests outside India.

**Tier 2: Cloudflare at the edge only.** The same Hono app runs on Node.js on the CSP. Hono and Drizzle are multi-runtime, and the domain package is pure TypeScript. Cloudflare stays as CDN, WAF and DDoS shield. This tier replaces `ZoneHub` and Queues with CSP equivalents, so it is the more expensive move.

Indian empanelled CSPs publish no entry prices. A ₹5,000–30,000-a-month MVP envelope is an unverified estimate that needs quotes through GeM (E). What keeps the exit cheap is discipline now:

- Repositories stay behind interfaces.
- Drizzle is used for all SQL.
- No FTS5 or other D1-only features.
- Durable Objects hold only ephemeral state, never the system of record.
- UUIDv7 keys.
- S3-API presigning for all file transfers.

## 11. Photo and media pipeline: compress on the phone, check in a queue, never trust the gallery

### Capture on the phone

The camera code is about 60 lines with no dependency (D). It runs in seven steps:

1. `getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1920}, height:{ideal:1080}}})`. `<input capture>` is never used, because the OS offers "selection from an existing file" through it ([MDN capture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture)) (V).
2. On shutter, `createImageBitmap(frame)` scales the frame to a **1,280 px long edge**, the optimised default that the headline cost uses. A burned-in watermark in Gujarati and English carries the IST date-time, ward, lat/lng, accuracy and task number. 1,600 px is the base-model budget and stays as a per-ward setting if MVP verifiers find 1,280 px too soft (D).
3. A Web Worker encodes with `convertToBlob({type:'image/webp', quality:0.7})`. It checks `blob.type` and falls back to JPEG 0.75, since unsupported types fall back to PNG ([MDN toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob)) (V).
4. A 320 px thumbnail of about 10–15 KB (E) is made from the same frame. Faces are blurred in it (Section 10).
5. `crypto.subtle.digest('SHA-256')` hashes both files. The hash becomes the R2 key and the dedupe key.
6. A 64-bit dHash is computed from a 9×8 grayscale downscale.
7. Free on-phone checks run: blur (Laplacian variance), darkness (mean luminance), accuracy above 30 m or a mock-location flag (BR-24), and the after photo's distance to the task point (50 m). The `MediaStream` tracks are then released to save battery and RAM on 2–3 GB phones.

| Photo (original size) | 1,280 px WebP q0.7 | 1,600 px WebP q0.7 | 1,600 px JPEG q0.7 |
|---|---|---|---|
| 4000×3000, 5.2 MB | **79 KB** | 112 KB | 196 KB |
| 4592×3056, 4.4 MB | **149 KB** | 215 KB | 268 KB |
| 4000×3000, 6.2 MB | **140 KB** | 225 KB | 272 KB |

The table is the research's own desktop benchmark: Pillow with libjpeg and libwebp, Lanczos resize, three 12–14 MP outdoor photos (E). Chrome's encoders may differ by about ±20% (E). Google states that lossy WebP is "25-34% smaller than comparable JPEG images at equivalent SSIM" ([Google WebP](https://developers.google.com/speed/webp)) (V). A 1,280 px WebP at about 120 KB plus a 15 KB thumbnail is the optimised cost model. The originals were 4.4–6.2 MB, so phones upload about 40 times less than raw camera files.

Canvas re-encoding does not carry the source EXIF. The research inferred this rather than confirming it officially. Time and place therefore come from the app fields and the server receipt time, never from file metadata (V/E).

### Checks in the `Q_PHOTO` consumer

The R2 `orig/` event puts one message on `Q_PHOTO`. The consumer runs with `max_batch_size` 10, `max_concurrency` 3 and retries with `delaySeconds` on 429. Pacing comes from Queues' configurable concurrency ([consumer concurrency](https://developers.cloudflare.com/queues/configuration/consumer-concurrency/)) (V).

| Check | Rule | Outcome |
|---|---|---|
| Integrity | Re-hash the stored bytes. Size and type must match the `photos` row. WebP or JPEG magic bytes required | Mismatch: `rejected`, and the phone re-uploads |
| Exact reuse (BR-03) | `sha256` already reserved city-wide at `/sync` | Blocked before upload |
| Near reuse (BR-03) | dHash Hamming distance ≤ 8 bits (A) against photos from the last 30 days in the same H3 r9 cell (`photo_hash_index`) | `near_dup_photo_id` flag; risk tier up |
| Location (BR-24) | After photo within 50 m of the task point; accuracy ≤ 30 m; no mock flag | Flag for review, never auto-reject |
| Time | Before is earlier than after; minimum gap per category; upload lag; `late_sync` (BR-22) | Flags feed the BR-12 risk tier |
| AI hint (BR-16) | When the after photo is checked: one **Clef-flash** call on the before/after pair, plus **ResNet-50** per photo | Probabilities stored in `photo_checks`, labelled "AI સૂચન". Advisory only: they cannot approve, return, file or merge |

**The AI call is budgeted (V/E).** Clef models convert images to input tokens, cap each image at 1,024 tokens and charge nothing for output ([clef-flash](https://developers.cloudflare.com/workers-ai/models/clef-flash/)) (V). A pair at the cap is about 8.13 neurons, or **$0.0000895 per task**. ResNet-50 costs $2.51 per million images ([Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)) (V). Together they come to **$21, $59 and $115 per 30 days** at low, medium and high load. A Llama 3.2 11B Vision design would cost $67, $171 and $332 (E, fixed inputs).

Meta's model card says English is the only supported language for image+text ([Llama 3.2 Vision card](https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/MODEL_CARD_VISION.md)) (V). Prompts therefore use English and enumerated codes, and the phone shows Gujarati labels.

Clef and Clairic share a limit of 500 requests a minute, and text generation is limited to 300 ([Workers AI limits](https://developers.cloudflare.com/workers-ai/platform/limits/)) (V). An AI Gateway rate limit of about 450 a minute (A) returns 429 before Workers AI does. Gateway logging runs with `cf-aig-collect-log-payload: false`, so photos are never stored in logs ([AI Gateway logging](https://developers.cloudflare.com/ai-gateway/observability/logging/)) (V).

Sending 512×384 copies instead of full frames would cut Clef cost to about 2.38 neurons per pair (V-derived). The headline does not take this saving, because accuracy at that size is unmeasured. The whole AI step sits behind a feature flag until SMC accepts that Workers AI cannot be pinned to India (Section 10).

### Documents, voice notes and the basemap

**Documents** are PDFs or images, at most 10 MB. They use `POST /api/v1/uploads` for a presigned PUT under `docs/{zone}/{yyyy}/{mm}/{sha256}.{ext}`, then `/complete`, which HEADs the object and checks it.

**Voice notes** are an optional P2 add-on. A 30-second Opus recording becomes a document whose MIME type is added by a P2 migration. Whisper-large-v3-turbo transcribes it with `language: "gu"` at $0.000513 per audio minute ([whisper-large-v3-turbo](https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/)) (V). At 10% of tasks that adds about $0.22–1.05 a day, outside the headline (E).

**The basemap** is the 5.2 MB Surat PMTiles file at `tiles/surat-YYYYMMDD.pmtiles`, served through the Worker with HTTP Range support. The research did not verify whether static assets honour Range, so the Worker path is used. Phones precache the whole file ([Protomaps on Cloudflare](https://docs.protomaps.com/deploy/cloudflare)) (V/D).

### Retention and lifecycle in `ss-media`

| Prefix | Content | Rule (D) |
|---|---|---|
| `orig/` | Originals (and P2 voice notes) | Delete after 365 days |
| `thumb/` | Face-blurred thumbnails | Delete after 1,095 days |
| `docs/` | PDFs and images | Delete after 1,095 days |
| `hold/` | Legal-hold copies | No rule; deleted only by the release job |
| `exports/` | Ward and zone CSVs, CMS nightly file | Delete after 30 days, because exports regenerate |
| `backups/d1/daily/` · `backups/d1/weekly/` | Incremental and weekly full logical dumps | 35 days · 365 days |
| `backups/archive/` | Archived events and tasks (system of record for history) | No expiry; bucket lock for 1,095 days |
| `logs/requests/` | Logpush request logs | Delete after 180 days |
| `logs/security/` | Nightly `security_log` exports | Delete after 365 days; bucket lock for 365 days |
| `tiles/` | PMTiles | No rule |

Lifecycle rules can expire objects after N days, and deletion usually follows within 24 h ([R2 lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)) (V). Bucket locks block deletion and overwrite by prefix and override lifecycle rules ([R2 bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/)) (V). They protect the archive and the security logs from a leaked key, and from an operator mistake. Eleven-nines durability "does not protect against deletion" ([R2 durability](https://developers.cloudflare.com/r2/reference/durability/)) (V).

**Legal hold (D).** A task gets a `legal_holds` row when it enters Appeal, when vigilance opens a case, or when an RTI or court request names it. Each night, `WF_ARCHIVE` copies every held task's originals and thumbnails older than 330 days to `hold/{taskId}/` with `CopyObject` (one Class A op each). It sets `copied_at`. Release deletes the copies, and deletes are free.

**Cloudflare Images was rejected on cost.** Server-side blur of every thumbnail through Images would cost about $954 a month at medium: 1.9M transformations, less 5,000 free, at $0.50 per 1,000 (E from the Section 4 prices). Blurring on the phone costs nothing.

## 12. Offline mode and sync: a whole shift without signal

### Local storage on the phone

```ts
// packages/shared/offline/db.ts  (Dexie 4)
export const db = new Dexie('safai-setu');
db.version(1).stores({
  outbox:  'opId, status, taskId, createdAt',   // sync envelope; payload AES-GCM encrypted
  blobs:   'sha256, photoId, state',             // encrypted original + thumbnail bytes
  tasks:   'id, [wardId+status], dueAt, changeSeq', // scoped cache from /sync deltas
  masters: 'key',                                 // categories, reason codes, beats, version
  meta:    'key'                                  // cursor, deviceId, clockOffsetMs, keyRef
});
```

**Every capture is atomic (D).** One Dexie transaction writes the outbox op and its photo blobs, then calls `registration.sync.register('outbox')`.

**The outbox drains on six triggers (D):** the service worker `sync` event, `online`, `visibilitychange` to visible, app start, after each capture when online, and the "Sync now" button. The drain loop:

1. Sends up to 50 ops in `createdAt` order. Ops for the same task keep their order, and the server applies them in array order.
2. Applies each result: `applied` and `duplicate` mark the op done; `conflict` replaces local state and shows a Gujarati notice; `rejected` shows the error key.
3. Uploads the bytes for any `uploads` entries, two at a time.
4. Repeats while the server says there are more changes.

Failures back off exponentially with jitter, from 1 s up to 5 minutes. The home screen always shows outbox status, for example "3 રિપોર્ટ બાકી છે" ("3 reports pending").

**Background Sync is a bonus, not the mechanism.** Chrome retries a failed sync "with exponential back-off". However, "You can only register for a sync event when the user has a window open" ([Chrome Background Sync](https://developer.chrome.com/blog/background-sync)) (V). MDN marks the API "not Baseline" ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API)) (V). Android OEM battery savers rank Xiaomi and Samsung among the worst ([dontkillmyapp](https://dontkillmyapp.com/)) (V). Foreground triggers therefore carry the design.

**Storage is protected but finite.** An origin can use up to 60% of disk, but default storage is "best effort" and is evicted least-recently-used first ([web.dev storage](https://web.dev/articles/storage-for-the-web)) (V). The app calls `navigator.storage.persist()` after install and after the notification grant. Chrome grants it silently on engagement heuristics ([web.dev persistent storage](https://web.dev/articles/persistent-storage)) (V).

The outbox is capped at **300 MB** and warns at 80%. That holds about 2,200 photos at 135 KB, more than a week of a gang's evidence (E). At the cap, new captures are blocked until a sync. A diagnostics screen shows `estimate()`. Blobs are purged when a delta reports the photo `checked`, or 7 days after upload. Thumbnails of the worker's own tasks are kept for 30 days of history.

**Encryption at rest (D).** CERT-In 6.2.4 asks for no plaintext user data on the device. At enrollment the app creates a non-extractable AES-GCM 256 `CryptoKey`. Outbox payloads and blobs are encrypted with a fresh IV per record, and only IDs and status stay plaintext for indexes. Sign-out, or a 403 `err.device.blocked`, wipes the database and the key.

### Read caching and the service worker

TanStack Query persists its cache to IndexedDB through the async-storage persister, because localStorage is too small and synchronous on low-end phones (app-stack inference). Field lists read from the Dexie `tasks` table first (`networkMode: 'offlineFirst'`).

Supervisor actions (triage, assign, verify, appeals) are online-only REST calls with `If-Match`. A verdict on stale data is worse than a short wait, and the UI says so (D).

The custom `injectManifest` service worker caches by route:

| Route | Strategy |
|---|---|
| App shell, fonts, Gujarati catalogue, ward GeoJSON, PMTiles | Precache |
| `/api/v1/masters` | StaleWhileRevalidate |
| Thumbnails | Cached on view |
| `/api/auth/*`, `/api/v1/sync`, originals | Never cached |

**Time and versions (D).** `clockOffsetMs` is measured from the server's `Date` header on every sync. The server flags `late_sync` (more than 24 h, BR-22) and `clock_jump` (more than 5 minutes). It never rejects either. A 426 response forces a service-worker update. Dexie migrations use `db.version(n).upgrade()`. The server accepts the previous op schema for 30 days, so a phone that was offline during a release still drains.

**Tests.** Playwright covers this layer with `context.setOffline(true)`, a fake camera (`--use-fake-device-for-media-stream`), `setGeolocation` and CPU throttling. `@cloudflare/vitest-plugin` checks idempotency replays and 422 mismatches inside workerd ([Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)) (V).

## 13. Real-time updates, notifications and dashboards

### Live updates through ten `ZoneHub` objects

| Item | Design (D, with V limits) |
|---|---|
| Objects | `ZONEHUB.idFromName("zone-01" … "zone-09")` and `"city"`, created with `locationHint: "apac"`, a best-effort hint ([DO data location](https://developers.cloudflare.com/durable-objects/reference/data-location/)) |
| Connect | `GET /api/v1/realtime/ticket` returns a 60 s HMAC ticket. The client opens `wss://…/api/v1/realtime?ticket=`. The Worker checks it and forwards the Upgrade to the stub. The Upgrade is one Workers request, and "Messages routed through a Worker don't count" ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)) |
| Accept | `ctx.acceptWebSocket(ws, tags)` with tags `ward:W-12`, `role:ssi`, `user:<id>`, `beat:<id>`. Limits are 10 tags, 256 characters each. `serializeAttachment` (≤ 16 KB) holds the user and scope ([DO State API](https://developers.cloudflare.com/durable-objects/api/state/); [DO WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)) |
| Keep-alive | `setWebSocketAutoResponse("ping","pong")`, which does not wake the object. No alarms or intervals, because they prevent hibernation (same pages) |
| Broadcast | After each zone commit, the Worker calls `stub.broadcast({w, seq, ids})` over RPC. The object sends to `getWebSockets("ward:W-12")` and to role tags. Outbound messages are coalesced in a 50–100 ms window, as the docs recommend |
| Message | `{"t":"chg","z":"03","w":"W-12","seq":184472,"ids":["0194e9c0-…"]}`. Only what changed. Field phones then call `/sync`; web screens invalidate the TanStack Query keys |
| City hub | Receives only escalations, CCTV alerts and breach events, not every commit, to keep DO requests down |
| Capacity | 20,000 peak sockets ÷ 10 = 2,000 per object, against a 32,768 Hibernation cap and a soft 1,000 requests/s per object ([DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/)) |
| Reconnect | `partysocket` with exponential backoff and jitter, so 20,000 phones do not reconnect at once after a deploy or outage. Each reconnect pulls a delta first. After 3 failures the app falls back to 60 s polling, with a "live updates paused" chip |

**Duration dominates the DO bill.** It is billed at 128 MB per awake object. Hibernated objects accrue none, but `accept()` without hibernation is billed for the whole connection ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)) (V). The model assumes all 10 objects stay awake 12 hours a day: 10 × 43,200 s × 0.125 GB × 30 = 1.62M GB-s, or **$15.25** after the 400,000 included. That is an upper bound, because hibernation starts after 10 s idle (fixed inputs).

Per-ward objects would multiply the number of awake objects for no capacity gain. That option is rejected. Real-time is a convenience: correctness comes from `/sync`, so a Durable Object outage degrades freshness, not data.

### Web Push notifications

Notifications are Web Push only, in Gujarati, during shift hours (D). There are no SMS alerts.

| Kind | Trigger | To | Urgency |
|---|---|---|---|
| `assigned` | Task assigned or reassigned | Mukadam (beat) | high |
| `returned` | Verifier returned work | Mukadam, SSI | high |
| `sla75` | 75% of deadline used | SI, Mukadam | normal |
| `sla_breach` | 100% of deadline, then + 24 h | Chief SI, then DyHO | high |
| `verify_waiting` | `UnderVerification` and both photos checked; unverified at 8 working hours goes to Chief SI | SSI or SI on the verification queue | normal |

**Delivery pipeline (D/V).** Each notification is one `Q_PUSH` message (42,500 a day at medium). The consumer batches 25–50 messages, loads `push_subscriptions` from `ss-central`, builds VAPID requests with `@pushforge/builder` (`buildPushHTTPRequest`, WebCrypto, Workers-compatible) and `fetch`es the push endpoints. It sets `TTL: 3600` and deletes subscriptions on 404 or 410 ([PushForge](https://github.com/draphy/pushforge)) (V).

The classic `web-push` package relies on Node APIs ([web-push](https://github.com/web-push-libs/web-push)) (V). Chrome's endpoints are FCM, so no Firebase project is needed ([web.dev push](https://web.dev/articles/push-notifications-overview)) (V). Off-shift messages are re-sent with `delaySeconds` set to the next shift start, at most 24 h ([Queues limits](https://developers.cloudflare.com/queues/platform/limits/)) (V), and marked `held_off_shift`.

**Reliability.** Payloads are tiny: the display number plus a Gujarati title and body. The service worker deep-links to `/t/{id}` and reads from Dexie. Push is best effort on OEM-throttled phones. Onboarding includes "Chrome → Battery → Unrestricted", and every alert also appears in the inbox and through `ZoneHub`. The ladder never reassigns work automatically (BR-18).

### Dashboards

The 5-minute cron writes about 40 KV keys: `snap:city`, `snap:zone:01`…`09`, and 30 cluster and ward-group keys. That is 0.35M writes a month, inside the 1M included (E). Each key is written once every 5 minutes, well under KV's 1 write per second per key ([KV limits](https://developers.cloudflare.com/kv/platform/limits/)) (V).

The dashboard API reads KV with `cacheTtl: 60`. KV is "eventually consistent" and can take "up to 60 seconds or more" to show a change elsewhere ([How KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/)) (V). Every tile therefore shows "updated N min ago".

Trends read `ward_daily_stats`. Heavy reports (the weekly review pack, the pendency buckets 0–2, 3–7, 8–15 and 16+ days, and filing rates) are built nightly as CSV in `exports/`. ECharts 6 loads only on dashboard routes.

**Analytics Engine (`EVENTS` → `ss_events`)** records business events only: `task.created`, `task.closed` with duration, `photo.flagged`, `sla.breach`, `sync.conflict`. That is 5.1M points a month at medium. It is kept for 3 months and is not yet billed ([AE pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/); [AE limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)) (V). It drives ops graphs, not records.

## 14. Estimated consumption: every line from a stated formula

The model counts month 12 at the three loads. The assumptions are all A:

- 30-day months, 5 ms of CPU per API request and 100 D1 rows read per request.
- D1 rows written per day = tasks × 51 + DAU × 4.
- D1 hot storage is 1.9 KB per task kept 13 months, plus 2.4 KB of events per task kept 90 days.
- R2 takes 2 PUTs and 3.5 cache-miss reads per photo, at $0.0185/GB-month for a new account in 2027.
- DO requests = DAU × 10 connections + DAU × 20 messages ÷ 20 + one request per event, with 10 objects awake 12 h at 128 MB.
- KV reads = DAU × 10 a day; KV writes = 40 keys every 5 minutes.
- Logs are 1 KB per request with 20% sampling.
- Costs convert at ₹92.91/USD (FBIL, 23 Dec 2026) ([CEIC](https://www.ceicdata.com/en/india/foreign-exchange-rate-reserve-bank-of-india/foreign-exchange-rate-rbi-reference-rate-us-dollars)) plus 18% GST.

| Monthly item | Formula (medium shown) | Low | Medium | High |
|---|---|---|---|---|
| Workers requests | DAU × 55 × 30; (n − 10M) × $0.30/M | 41.2M → $9.38 | 82.5M → $21.75 | 132M → $36.60 |
| Workers CPU | requests × 5 ms; (n − 30M) × $0.02/M | 206M ms → $3.52 | 412M ms → $7.65 | 660M ms → $12.60 |
| D1 rows written | (21,250 × 51 + 50,000 × 4) × 30; over 50M at $1/M | 16.0M → $0 | 38.5M → $0 | 72.0M → $22.02 |
| D1 rows read | requests × 100; 25B included | 4.1B → $0 | 8.2B → $0 | 13.2B → $0 |
| D1 hot storage, month 12 | (n − 5 GB) × $0.75 | 7.7 GB (0.86/zone) → $2.05 | 19.3 GB (2.15/zone) → $10.75 | 37.1 GB (4.12/zone) → $24.08 |
| R2 data added per day | photos × 220 KB | 5.6 GB | 14.0 GB | 26.9 GB |
| R2 storage, month 12 | 365 days × daily; × $0.0185 | 2.05 TB → $37.70 | 5.12 TB → $94.52 | 9.83 TB → $181.65 |
| R2 Class A | photos × 2 × 30; (n − 1M) × $4.50/M | 1.53M → $2.39 | 3.83M → $12.71 | 7.34M → $28.55 |
| R2 Class B | photos × 3.5 × 30; over 10M at $0.36/M | 2.68M → $0 | 6.69M → $0 | 12.85M → $1.03 |
| DO requests | (500k + 50k + 170k) × 30; (n − 1M) × $0.15/M | 10.3M → $1.39 | 21.6M → $3.09 | 36.2M → $5.28 |
| DO duration | 10 × 43,200 s × 0.125 GB × 30; (n − 0.4M) × $12.50/M | 1.62M GB-s → $15.25 | 1.62M GB-s → $15.25 | 1.62M GB-s → $15.25 |
| Queues | 127,500 msgs × 3 ops × 30; (n − 1M) × $0.40/M | 4.6M → $1.44 | 11.5M → $4.19 | 22.0M → $8.41 |
| KV reads / writes | DAU × 10 × 30; (n − 10M) × $0.50/M | 7.5M / 0.35M → $0 | 15.0M / 0.35M → $2.50 | 24.0M / 0.35M → $7.00 |
| Workers Logs ingest | requests × 20% × 1 KB; 50 GB included | 8.2 GB → $0 | 16.5 GB → $0 | 26.4 GB → $0 |
| Analytics Engine points | events × 30; 10M included | 2.0M | 5.1M | 9.8M |
| Egress | R2 and Workers have none | $0 | $0 | $0 |
| Workers Paid base | — | $5 | $5 | $5 |
| **Total, month 12, before AI and SMS** | | **$78.11 (≈ ₹8,563)** | **$177.41 (≈ ₹19,450)** | **$347.47 (≈ ₹38,094)** |
| Steady state (originals 1 yr, thumbnails 3 yr) | | $85.36 (≈ ₹9,358) | $195.53 (≈ ₹21,437) | $382.27 (≈ ₹41,910) |

The prices are from [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [R2 pricing](https://developers.cloudflare.com/r2/pricing/), [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/), [KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) and [Observability pricing](https://developers.cloudflare.com/observability/pricing/) (V). The R2 rate rises from $0.015 under Cloudflare's December 2026 change ([R2 pricing changelog](https://developers.cloudflare.com/changelog/post/2026-12-08-r2-pricing-update/)) (V).

**R2 storage is the largest line in every scenario.** That is why photo size, not request count, is the main cost lever. Unsampled logs at medium would add about $9. D1 rows written cross the included 50M only at high load. The archive purge in Section 7 could add up to about $4 at medium (E sensitivity). The total does not include it.

## 15. Free-tier feasibility and monthly cost: ₹0 only for the pilot

### Free capacity against medium demand

| Free allowance | Free limit (V) | Medium demand (E) | Verdict |
|---|---|---|---|
| Workers requests | 100,000/day; Error 1027 after, reset 00:00 UTC (05:30 IST) ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)) | 2.75M/day | 27.5× over |
| Workers CPU | 10 ms per request | 5 ms average, with spikes (auth, consumers) | Fragile |
| D1 rows written / read | 100k / 5M per day ([D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)) | 1.28M / 275M per day | 13× / 55× over |
| D1 storage and databases | 500 MB per DB, 5 GB total, 10 DBs ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) | 19.3 GB; 10 DBs for production alone | Over; no room for staging |
| R2 | 10 GB-month, 1M Class A, 10M Class B ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)) | +14 GB/day; 3.83M Class A | Over on day 1 |
| KV | 100k reads and 1,000 writes per day ([KV pricing](https://developers.cloudflare.com/kv/platform/pricing/)) | 500k reads; 11,520 writes | Over |
| DO | 100k requests and 13,000 GB-s per day ([DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)) | 720k requests; up to 54,000 GB-s | Over |
| Queues | 10,000 ops/day, 24 h retention ([Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/)) | 382,500 ops/day | 38× over |
| Workers AI | 10,000 neurons/day ([Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)) | ≈ 187,000 neurons/day | Gone in the first minutes of the shift |
| Workers Logs | 0.5 GB/day; ingestion stops at the cap ([Observability pricing](https://developers.cloudflare.com/observability/pricing/)) | 0.55 GB/day at 20% sampling | Stops late in the day; Logpush is Paid-only |
| Cron triggers / Workflows | 5 triggers; 3,000 steps/day ([Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/)) | 2 triggers; nightly steps | Fits |

Workers Free carries about **1,000–2,500 daily users** at 40–100 requests each (E). At 1 lakh staff, a ₹0 bill is not possible.

### The pilot does fit, and still should not run on Free

| Pilot (440 users, one ward) | Use per day (E) | Free limit | Fits? |
|---|---|---|---|
| Workers requests | 440 × 55 ≈ 24,000 | 100,000 | Yes |
| D1 rows written | ≈ 220 tasks × 51 + 440 × 4 ≈ 13,000 | 100,000 | Yes |
| Queue operations | ≈ 4,000 | 10,000 | Yes |
| R2 storage | ≈ 145 MB/day | 10 GB-month | For about the first 2 months |
| DO requests | ≈ 6,600 | 100,000 | Yes |
| Workers AI | ≈ 1,940 neurons | 10,000 | Yes |
| KV writes | 40 keys × 288 = 11,520 | 1,000 | **No**: cut to 3 keys every 5 minutes (864), or snapshot less often |
| D1 databases | 10 (production) | 10 per account | Staging needs Paid or a second account |

**Recommendation (D):** take Workers Paid from day one, at **$5 ≈ ₹548 a month including GST**. It buys 30 s CPU and removes the hard daily stop at 05:30 IST, which falls just before the morning shift. It also gives Queues 4–14 days of retention, Logpush for CERT-In's 180 days, and room for staging databases.

### Monthly cost at month 12: base and optimised

| Line ($/month) | Low base | Low opt. | Medium base | Medium opt. | High base | High opt. |
|---|---|---|---|---|---|---|
| Workers Paid base | 5.00 | 5.00 | 5.00 | 5.00 | 5.00 | 5.00 |
| Workers requests | 9.38 | 6.00 | 21.75 | 15.00 | 36.60 | 25.80 |
| Workers CPU | 3.52 | 2.40 | 7.65 | 5.40 | 12.60 | 9.00 |
| D1 rows written | 0 | 0 | 0 | 0 | 22.02 | 22.02 |
| D1 storage | 2.05 | 2.05 | 10.75 | 10.75 | 24.08 | 24.08 |
| R2 storage | 37.70 | 23.06 | 94.52 | 57.93 | 181.65 | 111.39 |
| R2 Class A | 2.39 | 2.39 | 12.71 | 12.71 | 28.55 | 28.55 |
| R2 Class B | 0 | 0 | 0 | 0 | 1.03 | 1.03 |
| DO requests | 1.39 | 1.39 | 3.09 | 3.09 | 5.28 | 5.28 |
| DO duration | 15.25 | 15.25 | 15.25 | 15.25 | 15.25 | 15.25 |
| Queues (ops + consumer invocations) | 1.46 | 1.46 | 4.24 | 4.24 | 8.50 | 8.50 |
| KV | 0 | 0 | 2.50 | 2.50 | 7.00 | 7.00 |
| Logpush + log storage in R2 | 2.48 | 1.67 | 5.45 | 3.83 | 9.03 | 6.43 |
| Workers AI (Clef-flash + ResNet-50) | 21.00 | 21.00 | 59.00 | 59.00 | 115.00 | 115.00 |
| **Total USD** | **101.61** | **81.66** | **241.91** | **194.69** | **471.59** | **384.33** |
| **INR incl. 18% GST** | **₹11,139** | **₹8,952** | **₹26,521** | **₹21,345** | **₹51,702** | **₹42,136** |

"Optimised" means two changes. Batched `/sync` brings requests to 40 per user a day instead of 55. Photos shrink to 120 KB WebP plus a 15 KB thumbnail instead of 200 + 20 KB, which takes medium R2 at month 12 from 5.12 TB to 3.14 TB. The optimised design is the one specified here.

Three billing details are already included in the table:

- Queue consumer invocations add $0.02, $0.05 and $0.09.
- Worker-to-DO calls are DO requests, not extra Workers requests.
- Logpush includes 10M logged requests, then $0.05 per million ([Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/)) (V).

R2 Infrequent Access costs $0.01/GB-month plus a $0.01/GB retrieval fee and a 30-day minimum ([R2 storage classes](https://developers.cloudflare.com/r2/buckets/storage-classes/)) (V). At medium it would save only $4.57–13.18 net, so year 1 stays on Standard. P3 revisits it.

### OTP, headline and month by month

Passkeys cover about 90% of logins, so OTP is used only for enrollment, recovery and fallback. OTP then costs **≈ ₹1,150–1,700 a month before GST (≈ $12–18)**. MSG91 packs run ₹0.16–0.25 per SMS ([productgrowth SMS OTP](https://productgrowth.in/numbers/sms-otp-cost-india/)) (V, secondary). WhatsApp authentication is ≈ ₹0.115 ([chatmaxima](https://chatmaxima.com/whatsapp-api-pricing/india/)) (V, secondary).

One-time enrollment of 100,000 staff by SMS costs **≈ ₹16,000–25,000**. At the realistic 7,000–15,000 users, that falls to about ₹1,100–3,750 (E).

> **Headline (medium, optimised, month 12, including AI and OTP): ≈ $213 a month ≈ ₹23,350 including 18% GST.** Low ≈ $100 ≈ ₹10,960. High ≈ $403 ≈ ₹44,140.

```mermaid
%%{init: {"themeVariables": {"xyChart": {"plotColorPalette": "#257de0, #f47230, #00b894"}}}}%%
xychart-beta
  title "Monthly Cloudflare + OTP cost, optimised design (USD)"
  x-axis "Month" [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  y-axis "USD per month" 0 --> 450
  line [76, 78, 80, 82, 84, 86, 88, 91, 93, 95, 98, 100]
  line [148, 153, 160, 166, 172, 178, 184, 190, 196, 201, 207, 213]
  line [275, 288, 302, 313, 325, 336, 347, 358, 369, 380, 392, 403]
```

*Lines, bottom to top: low (blue), medium (orange), high (aqua). The table below holds the exact values.*

| Month | Low | Medium | High |
|---|---|---|---|
| 1 | $76 (₹8,337) | $148 (₹16,211) | $275 (₹30,121) |
| 2 | $78 (₹8,561) | $153 (₹16,812) | $288 (₹31,619) |
| 3 | $80 (₹8,786) | $160 (₹17,591) | $302 (₹33,106) |
| 4 | $82 (₹9,011) | $166 (₹18,247) | $313 (₹34,358) |
| 5 | $84 (₹9,235) | $172 (₹18,903) | $325 (₹35,610) |
| 6 | $86 (₹9,460) | $178 (₹19,560) | $336 (₹36,862) |
| 7 | $88 (₹9,695) | $184 (₹20,192) | $347 (₹38,076) |
| 8 | $91 (₹9,947) | $190 (₹20,823) | $358 (₹39,289) |
| 9 | $93 (₹10,200) | $196 (₹21,455) | $369 (₹40,502) |
| 10 | $95 (₹10,453) | $201 (₹22,087) | $380 (₹41,715) |
| 11 | $98 (₹10,706) | $207 (₹22,719) | $392 (₹42,929) |
| 12 | $100 (₹10,958) | $213 (₹23,351) | $403 (₹44,142) |

Cost rises every month because R2 and D1 storage start empty and fill. Year 2 adds thumbnail retention (3 years), while originals stay capped at 1 year. Steady state therefore sits only modestly above month 12.

**Billing mechanics.** Cloudflare has been GST-registered in India since 1 October 2023 ([Cloudflare sales tax](https://developers.cloudflare.com/billing/understand/sales-tax/)) (V). The billing currency for Indian self-serve accounts was not confirmed. A municipal body may find international card payment hard, so GeM or an Indian reseller is the likely route (E).

### Costs outside Cloudflare

| Item | Cost | Label |
|---|---|---|
| CERT-In-empanelled VAPT (web app, API, PWA) | ₹1–3 lakh before go-live, about the same yearly and after major releases. Vendor quotes range from ₹60k to ₹5 lakh ([tcsa.in](https://www.tcsa.in/resources/vapt-cost-india-2026); [qualysec](https://qualysec.com/cert-in-vapt-audit-cost-india/)) | E |
| TRAI DLT registration (entity, header, templates) | Mandatory ([TRAI](https://trai.gov.in/advice-to-senders)); per-operator fees not found | V / gap |
| Enrollment SMS | ₹16,000–25,000 once at 1 lakh | E |
| Business zone for India routing | $200–250 a month, only if Phase 0 measurements show Free or Pro traffic leaving India ([plans](https://www.cloudflare.com/plans/)) | Conditional |
| Exit path (Postgres + object store on an Indian MeitY CSP) | ≈ ₹5,000–30,000 a month for an MVP; needs quotes | E, unverified |
| STQC CQW certification for GIGW 3.0 (if public-facing) | Fees not found ([STQC](https://stqc.gov.in/website-quality-certification-0)) | Gap |

## 16. Free-tier limits and mitigations: what binds first and what we do about it

All figures are Workers Paid unless the row says otherwise (V from the linked page). Mitigations are D.

| Limit | Value | Where it bites | Mitigation |
|---|---|---|---|
| D1 database size ([D1 limits](https://developers.cloudflare.com/d1/platform/limits/)) | 10 GB, "cannot be increased" | One city database would reach about 19–37 GB in a year | 9 zone databases, at most 4.12 GB each at high load by month 12. Events archived at 90 days and tasks at 13 months. Alert at 6 GB. A zone can split by ward group, routed through `task_directory`. Exit through Hyperdrive |
| D1 throughput (same page) | Single-threaded; about 1,000 queries/s at 1 ms | Morning burst of up to 3,000 requests/s city-wide | Nine-way split; `batch()`; filter-plus-sort composite indexes; `rows_read` budgets checked in CI; dashboards from KV; retry error 7429 with jitter |
| D1 connections and statements (same page) | 6 connections per invocation; 100 bound parameters; 100 KB statement; 30 s query; 50 MB result | City-wide fan-out; bulk deletes | No live cross-zone queries. Chunked deletes use `WHERE id IN (SELECT … ORDER BY id LIMIT 1000)` with one parameter, never an ID list. Keyset pagination |
| D1 export ([import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/)) | "A running export will block other database requests"; FTS5 blocks export | Backups during shifts | Logical incremental dumps in small Workflow steps at 01:00 IST; no FTS5 |
| D1 Time Travel ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)) | 30 days; restore overwrites in place; 10 restores per 10 minutes | Older or partial recovery | Daily and weekly dumps in R2. Restore into a staging database first, then copy rows |
| Workers CPU and memory ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)) | 30 s default (5 min max); 128 MB per isolate; `waitUntil` 30 s | Exports, archive jobs | `limits.cpu_ms` 30,000. Long work goes to Queues and Workflows. CSVs are streamed. No image processing in the Worker |
| Workers connections and size (same page) | 6 simultaneous outgoing connections; 10,000 subrequests; 64 MiB bundle; 1 s startup | Push fan-out; cold start | Push consumer batches of 25–50 with concurrency inside 6. Lazy imports. The Worker bundle excludes UI code |
| Free daily stop (same page) | 100,000 requests a day, then Error 1027 until 05:30 IST | Any Free deployment | Workers Paid from day one |
| DO WebSockets ([DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/); [State API](https://developers.cloudflare.com/durable-objects/api/state/)) | 32,768 per object; soft 1,000 requests/s; 10 tags of 256 characters; 16 KB attachment | Live fan-out at 20,000 sockets | 10 objects at about 2,000 sockets each; coalesced broadcasts; the city hub gets escalations only |
| KV ([KV limits](https://developers.cloudflare.com/kv/platform/limits/); [How KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/)) | 1 write/s per key; eventually consistent (60 s or more) | Anything needing strong consistency | Snapshots and masters only; never sessions, limits or counters |
| Queues ([Queues limits](https://developers.cloudflare.com/queues/platform/limits/)) | 128 KB messages; 5,000 messages/s per queue; batches of 100; 250 concurrent consumers; 25 GB backlog; up to 14 days retention | Photo bursts; a broken consumer over a weekend | Messages carry IDs and keys only (one 64 KB operation). Retention set to 14 days. Dead-letter queues. `max_concurrency` paces AI calls |
| Queues delivery (same page, gap) | At-least-once and ordering not confirmed | Duplicate pushes or CMS rows | Idempotent consumers keyed by message content (`notifications.id`, `cms_sync` unique per task) |
| R2 writes and presign ([R2 limits](https://developers.cloudflare.com/r2/platform/limits/); [presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)) | 1 write/s per key; presign on the S3 domain only; PUT, no POST; up to 7 days | Upload design | Content-addressed unique keys; 10-minute PUT links; CORS rule for the app origin |
| R2 event notifications ([event notifications](https://developers.cloudflare.com/r2/buckets/event-notifications/)) | Delivery guarantee not stated | A lost event leaves a photo `pending_upload` | The 5-minute cron re-queues photos stuck for more than an hour |
| R2 REST API (same limits page) | 1,200 requests per 5 minutes per account; a practitioner hit the comparable D1 REST cap in production ([Sushidata](https://sushidata.com/blog/2026/05/19/outgrew-cloudflare-d1-everything-tried-building-solution/)) | Any hot path on REST | Bindings only at runtime. REST only for one-off operations |
| Rate-limit binding ([binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)) | Per location; eventually consistent; 10 or 60 s windows | Exact OTP quotas | `RL_USER` as a soft per-user limit; `RateGate` for exact limits |
| Free zone WAF ([custom rules](https://developers.cloudflare.com/waf/custom-rules/); [rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)) | 5 custom rules, no regex; 1 rate-limit rule (IP, 10 s) | Rule budget; CGNAT | The five rules in Section 10. The one rate-limit rule on `/api/auth/*`, with a generous threshold |
| Workers AI ([limits](https://developers.cloudflare.com/workers-ai/platform/limits/)) | Clef 500/min; text generation 300/min; 10,000 free neurons a day | Shift-start bursts | Queue pacing; AI Gateway limit of about 450/min; retry on 429; feature flag |
| Workflows ([limits](https://developers.cloudflare.com/workflows/reference/limits/)) | 1 MiB step result; 10,000 steps per instance; 7-day state retention | Archive jobs | Steps return counts and keys only; one instance per zone per night |
| Cron ([Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)) | UTC only; changes take up to 15 minutes; runs can be missed while they propagate | SLA sweep after a config change | The sweep is idempotent and keyed by `next_due_at`. The nightly job is keyed by date and re-runnable |
| Observability ([pricing](https://developers.cloudflare.com/observability/pricing/)) | 7-day retention; longer retention "planned" | CERT-In 180 days | Logpush to `logs/requests/` for 180 days; security log for 365 days |
| Analytics Engine ([limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/)) | 3-month retention; 250 points per invocation; billing not yet started | Long-term reporting | Ops graphs only; D1 and R2 CSV exports are the record |
| Passkeys ([Google passkeys](https://developers.google.com/identity/passkeys/supported-environments)) | Android 9 and above | Older phones | OTP plus device binding as a fallback, with Android 10+ as the supported baseline. Chrome 138 was the last release for Android 8/9 ([9to5Google](https://9to5google.com/2025/06/26/google-chrome-android-versions-no-longer-supported-2025/)) |

## 17. Backup, DR, monitoring and logging

### Backups and restore targets

| Asset | Protection (D, with V sources) | RPO / RTO target (A) |
|---|---|---|
| Zone and central D1 | Time Travel: any minute in 30 days, with `wrangler d1 time-travel restore <db> --timestamp=<unix>` and an undo bookmark ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)). `WF_ARCHIVE` writes nightly AES-GCM-encrypted NDJSON of rows changed since the last `change_seq` to `backups/d1/daily/{db}/{date}/`, and a weekly full dump to `backups/d1/weekly/`. Optional monthly `wrangler d1 export --remote` to an SMC machine in Surat, which also keeps a copy in India | RPO 1 minute (Time Travel) or 24 h (dumps); RTO 1 h per zone |
| Archived history | `backups/archive/`, bucket-locked for 1,095 days, with an `archive_manifest` row count and SHA-256 per part | RPO 0; RTO is retrieval of one task, in seconds |
| Photos | R2's eleven-nines durability. No second copy in year 1 because of cost. Tier-1 exit replicates to an India object store | Deletion risk is covered by scoped keys, not by copies |
| Field work not yet synced | The phone outbox (300 MB, encrypted) | RPO 0 for submitted evidence; work continues offline |
| KV snapshots, `RateGate` counters, sockets | Derived or ephemeral; rebuilt by the next cron run or reconnect | 5 minutes |
| Secrets and config | Wrangler secrets plus an offline copy in SMC's vault; config in Git | 1 h |

Two drills prove the targets (D). Every month, ISD restores one zone into `ss-zone-0N-stg` from Time Travel and replays the latest dump, and records the measured RTO. Every quarter, ISD runs a "Cloudflare down" tabletop: phones keep capturing, supervisors switch to the paper fallback for verification, and the outbox is drained after recovery.

### Designing for Cloudflare-wide incidents

| Incident (V) | What failed | Design response (D) |
|---|---|---|
| 12 Jun 2025, 2h28m ([post-mortem](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/)) | KV 90% failures; D1 and DO peak 22% errors; Queues unavailable; Turnstile siteverify failures | Sessions never in KV. Dashboards degrade to "snapshot unavailable". Server writes that must queue keep a `queued` status row, which the cron re-sends. A Turnstile failure falls back to a tighter `RateGate` limit |
| 18 Nov 2025, about 5h40m ([post-mortem](https://blog.cloudflare.com/18-november-2025-outage/)) | Global 5xx from the core proxy; Turnstile failed to load | Offline-first client; a "server unreachable" banner; nothing lost |
| 5 Dec 2025, about 25 min ([post-mortem](https://blog.cloudflare.com/5-december-2025-outage/)) | 28% of HTTP traffic | Same; jittered retries avoid a reconnect storm |
| 21 Mar 2025, 1h7m ([post-mortem](https://blog.cloudflare.com/cloudflare-incident-march-21-2025/)) | 100% of R2 writes failed; about 35% of reads | Photos wait in the outbox; links re-issue on the next sync; BR-25 blocks verification until bytes arrive |
| 6 Feb 2025 ([post-mortem](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/)) | R2 Gateway disabled by an abuse action | Same as above; no public bucket to be flagged |

Cloudflare's "Code Orange: Fail Small" programme followed these incidents ([post-mortem tag](https://blog.cloudflare.com/tag/post-mortem/)) (V). The design still assumes another multi-hour outage within a year (A).

### Monitoring, logging and alerts

**Logs.** Workers Logs keeps 7 days at `head_sampling_rate` 0.2 for live debugging ([Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)) (V). Head sampling cannot know the outcome of a request. Every request, errors included, therefore goes through Logpush (`workers_trace_events`) to `logs/requests/{DATE}`, kept 180 days, and every 5xx also writes an `api.error` point to `ss_events`. Logs are structured JSON: `requestId`, route, role, zone, `rows_read`, `rows_written`, latency and the problem `code`. Phone numbers, OTPs, tokens and photo bytes are never logged. Traces stay off except at 1–5% in staging.

**The security log** records logins, OTP sends, device blocks, role changes, exports, original-photo views and admin actions. It lives in `ss-central.security_log` for 30 days and is exported nightly to bucket-locked `logs/security/` for 365 days.

**Health checks in the 5-minute cron (D).** Each sends Web Push to the ISD on-call roster when a threshold is crossed. An external uptime probe on `/api/v1/health` covers the case where the Worker itself is down (A).

| Signal | Threshold (A) |
|---|---|
| 5xx rate (Analytics Engine SQL) | > 1% for 10 minutes |
| `/sync` p95 latency | > 2 s |
| Photos in `pending_upload` for more than 1 h | > 200 |
| Messages in any DLQ | > 0 |
| Push 404/410 rate | > 10% |
| Zone database size | > 6 GB |
| Spend against budget | 80% of the month's budget, checked against the dashboard's billable usage weekly |

**CERT-In incident runbook (D).** CERT-In requires reporting within **6 hours** of noticing an incident ([CERT-In guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf)) (V). The runbook has seven steps:

1. The on-call engineer opens an incident record with a UTC and IST timeline.
2. Contain the incident: block devices, revoke sessions by deleting session rows (the cookie cache lags up to 5 minutes), rotate secrets, flip the WAF maintenance rule if needed.
3. Preserve evidence by copying the relevant `logs/` objects to `hold/incident-{id}/`.
4. The CISO decides whether the incident is reportable by hour 4.
5. Report to CERT-In by hour 6.
6. Notify affected staff under DPDP where personal data is involved.
7. Write a post-mortem within 10 days.

## 18. CI/CD and step-by-step deployment

### From an empty account to production

Wrangler 4.x syntax is shown. Run `--help` to confirm the flags on the pinned 4.177, and add `--env staging` for staging resources (names end in `-stg`).

1. **Account.** Create an SMC-owned Cloudflare account with 2FA on every member and a billing route agreed with SMC accounts (GeM or reseller). Subscribe to Workers Paid. Add the portal hostname's zone on the Free plan.
2. **Repository.** `pnpm install`, then create a CI API token scoped to Workers Scripts, D1, R2, Queues, KV, Workflows and AI Gateway on this account only. Store it as a GitHub Actions secret.
3. **D1.** `wrangler d1 create ss-central --location apac`, then `wrangler d1 create ss-zone-01 --location apac` … `ss-zone-09`, and the same ten with `-stg`. Paste the IDs into `wrangler.jsonc`. The hint is best effort ([D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/)) (V).
4. **R2.**
   - `wrangler r2 bucket create ss-media --location apac` (and `ss-media-stg`).
   - Add the lifecycle rules from Section 11 with `wrangler r2 bucket lifecycle add` or the dashboard.
   - Add bucket locks on `backups/archive/` and `logs/security/`.
   - `wrangler r2 bucket cors set ss-media --file infra/r2-cors.json`, allowing the app origin, PUT and GET, and the signed headers.
   - Create an R2 S3 API token with object read/write on `ss-media` only.
   - Upload `tiles/surat-20261223.pmtiles` with `pmtiles extract` from the Protomaps daily build ([build](https://build.protomaps.com/20261223.pmtiles)).
5. **Queues.** `wrangler queues create ss-photo`, `ss-push`, `ss-cms`, then `ss-photo-dlq`, `ss-push-dlq`, `ss-cms-dlq`. Set message retention to 14 days. Then `wrangler r2 bucket notification create ss-media --event-type object-create --queue ss-photo --prefix orig/`.
6. **KV.** `wrangler kv namespace create ss-snap`.
7. **Turnstile and AI Gateway.** Create a Turnstile widget for the portal hostname (Free allows 20 widgets and 10 hostnames each ([Turnstile plans](https://developers.cloudflare.com/turnstile/plans/))) (V). Create the AI Gateway `safai-setu` with a rate limit of about 450/min, caching off and payload logging off.
8. **Secrets** for each environment, with `wrangler secret put <NAME> --env production`:
   - `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`
   - `VAPID_PRIVATE_JWK`
   - `OTP_GATEWAY_KEY`
   - `SESSION_SECRET`, which also signs WebSocket tickets
   - `TURNSTILE_SECRET`
   - `ARCHIVE_KEY`
   - From P2, `CMS_HMAC_KEY`
9. **Migrations.** `pnpm db:generate` (drizzle-kit) writes SQL to `packages/db/migrations/{central,zone}`. `pnpm db:migrate --env staging` runs `tools/migrate.ts`, which applies `wrangler d1 migrations apply <db> --remote` to all ten databases in order and stops at the first failure. Then seed the masters (zones, wards, beats, categories, SLA rules) and import the roster.
10. **First deploy.** `pnpm build`, then `wrangler deploy --env staging`. Smoke-test enrollment, `/sync`, photo upload, push and the WebSocket. Redeploy once after any plan upgrade, because "Versions deployed before upgrading keep the Free CPU default" ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)) (V).
11. **Logpush.** Create a `workers_trace_events` job to `r2://ss-media/logs/requests/{DATE}` through the API or dashboard. `"logpush": true` is already in the config ([Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/)) (V).
12. **Edge rules.** Add the five WAF custom rules and the `/api/auth/*` rate-limit rule. Leave Bot Fight Mode off. Put a Zero Trust Access application in front of `/admin*`, for up to 50 ISD users.
13. **Routing check.** From Jio, Airtel, Vi and BSNL SIMs in Surat, read `colo=` from `/cdn-cgi/trace` at shift times. Record the result for the Business-plan decision.
14. **Production.** Repeat steps 3–12 for production. Run the CERT-In VAPT on staging-equivalent production before go-live. Then `wrangler versions upload --env production` and `wrangler versions deploy <id>@10%`, watch errors for 30 minutes, and move to 100%.

### `wrangler.jsonc`

Bindings are not inherited by environments, so each environment lists its own. Staging repeats the production block with `-stg` names and its own IDs.

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "safai-setu",
  "main": "apps/portal/worker/index.ts",
  "compatibility_date": "2026-08-04",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "./apps/portal/dist/client",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  },
  "observability": { "enabled": true, "head_sampling_rate": 0.2 },
  "logpush": true,
  "limits": { "cpu_ms": 30000 },
  "triggers": { "crons": ["*/5 * * * *", "30 19 * * *"] },     // SLA sweep + snapshots; 01:00 IST nightly
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["ZoneHub", "RateGate"] }],

  // top level = local dev (Miniflare); IDs are placeholders
  "vars": { "APP_ENV": "dev", "APP_ORIGIN": "http://localhost:5173" },

  "env": {
    "production": {
      "routes": [{ "pattern": "<portal-host>", "custom_domain": true }],
      "vars": {
        "APP_ENV": "production",
        "APP_ORIGIN": "https://<portal-host>",
        "R2_S3_ENDPOINT": "https://<ACCOUNT_ID>.r2.cloudflarestorage.com",
        "R2_BUCKET": "ss-media",
        "AI_GATEWAY_ID": "safai-setu"
      },
      "d1_databases": [
        { "binding": "DB_CENTRAL", "database_name": "ss-central", "database_id": "<id>", "migrations_dir": "packages/db/migrations/central" },
        { "binding": "DB_Z01", "database_name": "ss-zone-01", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z02", "database_name": "ss-zone-02", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z03", "database_name": "ss-zone-03", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z04", "database_name": "ss-zone-04", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z05", "database_name": "ss-zone-05", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z06", "database_name": "ss-zone-06", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z07", "database_name": "ss-zone-07", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z08", "database_name": "ss-zone-08", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" },
        { "binding": "DB_Z09", "database_name": "ss-zone-09", "database_id": "<id>", "migrations_dir": "packages/db/migrations/zone" }
      ],
      "r2_buckets": [{ "binding": "MEDIA", "bucket_name": "ss-media" }],
      "kv_namespaces": [{ "binding": "SNAP", "id": "<id>" }],
      "durable_objects": {
        "bindings": [
          { "name": "ZONEHUB", "class_name": "ZoneHub" },
          { "name": "RATEGATE", "class_name": "RateGate" }
        ]
      },
      "queues": {
        "producers": [
          { "binding": "Q_PHOTO", "queue": "ss-photo" },
          { "binding": "Q_PUSH", "queue": "ss-push" },
          { "binding": "Q_CMS", "queue": "ss-cms" }
        ],
        "consumers": [
          { "queue": "ss-photo", "max_batch_size": 10, "max_batch_timeout": 5,  "max_retries": 5,  "max_concurrency": 3, "dead_letter_queue": "ss-photo-dlq" },
          { "queue": "ss-push",  "max_batch_size": 50, "max_batch_timeout": 5,  "max_retries": 3,  "dead_letter_queue": "ss-push-dlq" },
          { "queue": "ss-cms",   "max_batch_size": 20, "max_batch_timeout": 30, "max_retries": 10, "dead_letter_queue": "ss-cms-dlq" }
        ]
      },
      "workflows": [
        { "name": "ss-nightly-cms", "binding": "WF_NIGHTLY", "class_name": "NightlyCmsFile" },
        { "name": "ss-archive",     "binding": "WF_ARCHIVE", "class_name": "ArchiveWorkflow" }
      ],
      "ai": { "binding": "AI" },
      "analytics_engine_datasets": [{ "binding": "EVENTS", "dataset": "ss_events" }],
      "ratelimits": [{ "name": "RL_USER", "namespace_id": "1001", "simple": { "limit": 120, "period": 60 } }]
    },
    "staging": {
      "routes": [{ "pattern": "<staging-host>", "custom_domain": true }],
      "vars": { "APP_ENV": "staging", "APP_ORIGIN": "https://<staging-host>", "R2_BUCKET": "ss-media-stg", "AI_GATEWAY_ID": "safai-setu-stg" }
      // d1_databases: ss-central-stg, ss-zone-01-stg … ss-zone-09-stg (same bindings, own IDs)
      // r2 ss-media-stg; kv ss-snap-stg; queues ss-photo-stg / ss-push-stg / ss-cms-stg (+ -dlq);
      // workflows ss-nightly-cms-stg / ss-archive-stg; ai; ss_events_stg; ratelimit namespace 1002
    }
  }
}
```

The `RL_USER` binding needs Wrangler 4.36.0 or later ([rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)) (V). The Vite build through `@cloudflare/vite-plugin` writes the asset directory and a generated config, and Wrangler deploys from that output ([React on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/)) (V).

### Pipeline, migrations and rollback

The GitHub Actions pipeline uses `cloudflare/wrangler-action@v4.1.3` ([releases](https://github.com/cloudflare/wrangler-action/releases)) (V). It has four stages:

1. **Pull request.** Typecheck, lint, then Vitest in workerd: D1 migrations applied, `batch()` atomicity, idempotency replays and 422, the RBAC matrix and the BR-13 SQL guard. Then build, a bundle-size check (field shell under 200 KB gzip), Playwright offline and camera flows against `wrangler dev`, and `wrangler versions upload --env staging` as a preview.
2. **Merge to main.** Migrate staging, deploy staging, run smoke tests.
3. **Release tag.** A manual approval, then the production migration, `versions upload`, and `versions deploy` at 10% and then 100%.
4. **Nightly.** The rows-read budget suite runs against a seeded 4 GB zone.

The research did not verify whether wrangler-action v4 supports gradual deployments, so that step runs as a plain `wrangler` command in the action (E).

**Migrations are forward-only, expand then contract (D):**

1. Add the column, table or index.
2. Deploy code that writes both shapes.
3. Backfill in Workflow chunks.
4. Switch reads.
5. Drop the old shape a release later.

Before each production migration, the pipeline records `wrangler d1 time-travel info` for all ten databases. A failed migration on one zone stops the run, and the code release waits until all ten are on the same version (each database's `d1_migrations` table is checked).

**Rollback (V/D).** Workers keeps versions for 30 days, and the 100 most recent can be rolled back to ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)) (V). `wrangler rollback <version-id>` restores the code. Because migrations are additive, old code still runs on the new schema.

A bad data change is fixed with a forward migration. A destructive accident is reversed with `wrangler d1 time-travel restore` to the recorded timestamp, zone by zone. The restore also returns an undo bookmark. On phones, the service worker serves hashed assets and the 426 minimum-version check forces an update. Feature flags in the `config` table and the KV snapshot turn features off without a deploy.

## 19. Project folder structure

```text
safai-setu/
├─ apps/
│  └─ portal/                         # the single Worker + PWA (React 19, Vite 8)
│     ├─ index.html
│     ├─ vite.config.ts               # @cloudflare/vite-plugin, vite-plugin-pwa (injectManifest)
│     ├─ src/
│     │  ├─ main.tsx                  # TanStack Router root: two route trees, code-split
│     │  ├─ field/                    # F1–F8: Mukadam / SSI phone screens (< 200 KB gzip shell)
│     │  │  ├─ capture/               # getUserMedia, WebP encode worker, dHash, MediaPipe blur (lazy)
│     │  │  ├─ outbox/                # drain loop, upload queue, conflict UI
│     │  │  └─ routes/
│     │  ├─ web/                      # W1–W8, WA: supervisor, HQ, command centre, vigilance, admin
│     │  │  ├─ dashboards/            # ECharts 6 (lazy)
│     │  │  ├─ map/                   # MapLibre 6 + pmtiles (lazy)
│     │  │  └─ routes/
│     │  ├─ sw/service-worker.ts      # precache, push handler, sync event, runtime caching
│     │  └─ lib/                      # api client (hc<AppType>), query persister, crypto
│     ├─ worker/
│     │  ├─ index.ts                  # export default { fetch, queue, scheduled }; DO + Workflow exports
│     │  ├─ app.ts                    # Hono app: requestId → session → rbac → zoneDb → zod → handler → audit
│     │  ├─ routes/                   # auth, sync, tasks, appeals, photos, uploads, realtime, cms, admin…
│     │  ├─ consumers/                # photo.ts (checks + AI), push.ts (@pushforge), cms.ts
│     │  ├─ scheduled/                # sla-sweep.ts, snapshots.ts, reconcile.ts
│     │  ├─ workflows/                # NightlyCmsFile.ts, ArchiveWorkflow.ts
│     │  ├─ durable/                  # ZoneHub.ts, RateGate.ts
│     │  └─ lib/                      # presign (aws4fetch), problem+json, h3, hashing
│     └─ public/                      # icons, manifest, fonts (Noto Sans Gujarati), ward GeoJSON
├─ packages/
│  ├─ shared/
│  │  ├─ domain/task-machine.ts       # states, transitions, guards: the one source of truth
│  │  ├─ domain/risk.ts               # BR-12 risk tiers; BR-17 deadlines; ladder
│  │  ├─ schemas/                     # Zod 4 (server) / zod/mini (browser) request + op schemas
│  │  ├─ rbac/                        # role × action matrix, scope expansion, SoD rules
│  │  └─ offline/db.ts                # Dexie schema + migrations
│  ├─ db/
│  │  ├─ central/schema.ts            # Drizzle: auth, staff, roles, masters, directory, security_log
│  │  ├─ zone/schema.ts               # Drizzle: tasks, events, photos, verdicts…
│  │  └─ migrations/{central,zone}/   # drizzle-kit SQL, applied by wrangler d1 migrations
│  ├─ ui/                             # shadcn/ui components, Tailwind 4 tokens, Gujarati typography
│  ├─ i18n/                           # Lingui 6 catalogues (gu default, en), Intl formatters
│  └─ geo/                            # Turf point-in-polygon, H3 helpers, ward/beat lookups
├─ tools/
│  ├─ migrate.ts                      # apply migrations to all 10 databases in order
│  ├─ seed/                           # zones, wards, beats, categories, SLA, roster import
│  └─ budgets/                        # rows_read budget suite, bundle-size check
├─ tests/
│  ├─ worker/                         # Vitest 5 + @cloudflare/vitest-plugin
│  └─ e2e/                            # Playwright 1.66: offline, camera, geolocation, push
├─ infra/
│  ├─ r2-cors.json · r2-lifecycle.md · waf-rules.md · access.md
│  └─ logpush-job.json
├─ docs/
│  ├─ adr/                            # 0001-one-worker, 0002-zone-sharding, 0003-no-sync-engine, 0004-exit-path…
│  └─ runbooks/                       # restore, incident-6h, dlq-replay, zone-split, key-rotation, exit-tier1
├─ .github/workflows/ci.yml · deploy.yml · nightly.yml
├─ wrangler.jsonc
├─ pnpm-workspace.yaml
└─ package.json
```

## 20. MVP-to-production roadmap

| Phase | When | Scope | Exit gate |
|---|---|---|---|
| **Phase 0: decide and prove** | Weeks 0–6 | **Compliance decision (Gate 0)**: SMC's CISO and ISD choose in writing between (a) a Cloudflare-native pilot with the documented deviations, (b) Tier 1 from day one, or (c) Tier 2. Ask DST/GIL whether the GSDC circular applies. Measure India routing on four carriers. Validate MediaPipe blur and the speed of a 2 GB phone. Test that h3-js runs in workerd, that R2 honours the signed checksum, and that PMTiles Range works through the Worker. Register DLT entity, header and templates, and contract MSG91. Agree the billing route (GeM or reseller). Export the roster. Agree CMS route R1. Build a labelled set of 500 photo pairs for AI shadow tests | Gate 0 signed. DLT templates approved. Blur recall and the routing result recorded. Business-plan yes/no |
| **MVP: one health ward** | Months 2–4 | Enrollment and passkeys; `/sync` with all six op kinds; triage, assign, merge, verify and appeals; BR-01, 03, 12, 13, 15, 22–26 and 28; Web Push; ward and zone dashboards; route R1 (SI copies compliance into the CMS, then `/tasks/{id}/cms-copied`); Logpush and the security log; AI in shadow mode only. CERT-In VAPT before go-live | **Gate 1**: evidence complete ≥ 95%, adoption ≥ 80%, reopen rate no worse than baseline, **zero pay actions on app data**. Technical: zero lost ops in the outbox audit; restore drill passed; `/sync` p95 under 2 s from Surat |
| **P2: pilot zone** | Months 5–10 | All wards of one zone. `/cms/inbound` (HMAC) and the nightly `/cms/export/{date}` file (route R2); duplicates (W4); GVP register (BR-32); roster approvals (BR-30); vigilance sampling (BR-14); contractor and corporator roles; AI hints live if Gate 0 allowed it; optional voice notes; **TWA decision** for Play Integrity and mock-location signals in place of the case study's native Android app | **Gate 2**: reopen −30%, repeat −25%, audit pass ≥ 95%, appeal overturn 10–30%, CMS link live. Technical: measured cost within 20% of the model at measured DAU; zone database growth projected under 6 GB |
| **P3: all 9 zones** | Months 11–18 | Zones in waves, with one-week hypercare each. NIC Parichay for officers (CERT-In 5.22). Revisit R2 Infrequent Access. Execute the exit tier if Gate 0 or an audit requires it. Quarterly DR drills. Hand runbooks to ISD | City KPIs stable for **two quarters**; **ISD owns operations** |

The MVP ward sits far inside the free allowances (Section 15). It still runs on Workers Paid, so the pilot proves the production configuration rather than a cheaper one.

## 21. Technical risks and solutions

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | CERT-In and MeitY hosting rules block go-live, since Cloudflare is not empanelled and offers no India residency | High | High | Gate 0 decision before code ships. Exit path coded from day one (Drizzle, S3 presign, ephemeral DOs). Tier 1 can be ready in weeks |
| 2 | Free and Pro traffic is routed out of India (133–186 ms) | High | Medium | Offline-first client; one batched `/sync`; Phase 0 measurement; Business zone at $200–250 if needed |
| 3 | Multi-hour Cloudflare outage (five in 2025–26) | Medium | Medium | Encrypted outbox; cron reconciliation of queued work; paper fallback for verification; status banner |
| 4 | A hot zone saturates single-threaded D1 | Low–Medium | High | Batching, indexes and `rows_read` budgets; KV dashboards; split the zone; Hyperdrive + Postgres |
| 5 | Undocumented D1 errors (`Network connection lost`), as practitioners reported | Medium | Medium | Idempotent retries; error-rate alert; 503 + outbox keeps work safe |
| 6 | Phone storage eviction or a lost device loses evidence | Medium | High | `persist()`; metadata registered first; 300 MB cap with warnings; immediate device block; recovery flow |
| 7 | OEM battery savers delay push and sync | High | Medium | Foreground triggers; onboarding checklist; inbox and `ZoneHub`; ladder escalates to supervisors |
| 8 | Fake evidence (old photos, GPS spoofing) | High | High | In-app camera; SHA-256 and dHash; 50 m rule; mock flag; risk tiers; 5% weekly random audit (BR-14); TWA integrity signals in P2 |
| 9 | Self-certification or collusion in verification | Medium | High | BR-13 SQL guard; second-reviewer appeals; vigilance outside the chain; reassign-then-verify flag |
| 10 | Workers AI is inaccurate or not approved | Medium | Low | Advisory only (BR-16); shadow mode; labelled test set; feature flag; zero cost if off |
| 11 | Fast-moving or single-maintainer libraries (Hono 5, Better Auth, `@pushforge`) | Medium | Medium | Exact pins; vendor-copy push code; RFC 8291 tests; upgrade windows behind CI |
| 12 | Cost overrun from photo growth, a price rise or denial-of-wallet | Medium | Medium | Lifecycle caps; 1,280 px default; `RL_USER`, AI Gateway and consumer limits; monthly cost review against Section 15 |
| 13 | OTP SMS dropped by DLT scrubbing | Medium | Medium | Templates approved in Phase 0; WhatsApp authentication fallback; supervisor-assisted recovery |
| 14 | Staff see the app as surveillance | Medium | High | Task-only location (BR-26); no automatic pay action (BR-27); need-to-know performance (BR-29); a data-use screen in Gujarati; union briefing |
| 15 | A small ISD team cannot run the platform | Medium | High | One Worker and managed services; runbooks and ADRs; training in P2; vendor support contract through P3 |
| 16 | CMS integration slips | High | Medium | R1 manual copy first; nightly file (R2) next; HMAC inbound only when ISD is ready |
| 17 | A municipal body cannot pay a US card bill | High | Low | GeM or Indian reseller; prepaid budget approval |
| 18 | Leaked key or account takeover | Low | High | 2FA; scoped tokens; secrets never in Git; bucket locks; key rotation runbook |
| 19 | DPDP duties tighten by May 2027 | Medium | Medium | Build to the Act now: notice, access, retention and grievance flows |

### Closing judgement: build it on Workers Paid, decide compliance first

The technical case is strong. One TypeScript Worker, ten D1 databases, one R2 bucket and ten Durable Objects can carry the 1 lakh stress target. At the medium load the design costs **about ₹23,350 a month including GST**. At the realistic 7,000–15,000 users the bill falls close to the $5 base plus storage.

The binding constraint is legal, not technical. Before Phase 0 ends, SMC must decide whether a non-empanelled, non-India-resident platform is acceptable for the pilot. If it is not, the design has an exit tier ready: data in India behind Hyperdrive, and Cloudflare kept at the edge.

## References

Only URLs that appear in the research notes are listed, grouped by service or topic.

**SMC, Surat and the case study**
- [CLRA: Swept Aside report](https://clra.in/wp-content/uploads/2025/03/Swept-Aside-Report-English.pdf) · [Loktej: SMC cleaning campaign](https://english.loktej.com/article/29920/surat--municipal-corporation-engaged-in-cleaning-and-health-safety-campaign-at-war-level-after-heavy-rain) · [SMC ISD RTI disclosure 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Information%20Systems/02.pdf) · [SMC South Zone B RTI disclosure 01](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/01.pdf) · [SMC staff details](https://www.suratmunicipal.gov.in/Departments/StaffDetails) · [SMC CMS workflow](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf) · [SMC zones](https://www.suratmunicipal.gov.in/Zones/Functions)

**Workers, static assets and Pages**
- [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) · [Workers: React guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) · [Static assets billing and limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) · [Migrate from Pages to Workers](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/) · [Workers Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)

**D1**
- [D1 import and export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) · [D1 read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/) · [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) · [D1 debugging and errors](https://developers.cloudflare.com/d1/observability/debug-d1/) · [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) · [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) · [D1 Worker API](https://developers.cloudflare.com/d1/worker-api/d1-database/)

**R2**
- [R2 pricing update (changelog, 8 Dec 2026)](https://developers.cloudflare.com/changelog/post/2026-12-08-r2-pricing-update/) · [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) · [R2 bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/) · [R2 event notifications](https://developers.cloudflare.com/r2/buckets/event-notifications/) · [R2 object lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/) · [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/) · [R2 storage classes](https://developers.cloudflare.com/r2/buckets/storage-classes/) · [R2 limits](https://developers.cloudflare.com/r2/platform/limits/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/) · [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) · [R2 durability](https://developers.cloudflare.com/r2/reference/durability/)

**Workers KV**
- [How KV works](https://developers.cloudflare.com/kv/concepts/how-kv-works/) · [KV limits](https://developers.cloudflare.com/kv/platform/limits/) · [KV pricing](https://developers.cloudflare.com/kv/platform/pricing/)

**Durable Objects**
- [DO State API](https://developers.cloudflare.com/durable-objects/api/state/) · [DO WebSockets best practices](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) · [DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/) · [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) · [DO data location](https://developers.cloudflare.com/durable-objects/reference/data-location/)

**Queues**
- [Queues consumer concurrency](https://developers.cloudflare.com/queues/configuration/consumer-concurrency/) · [Queues limits](https://developers.cloudflare.com/queues/platform/limits/) · [Queues pricing](https://developers.cloudflare.com/queues/platform/pricing/)

**Workflows and Cron Triggers**
- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Workflows limits](https://developers.cloudflare.com/workflows/reference/limits/)

**Hyperdrive**
- [Hyperdrive limits](https://developers.cloudflare.com/hyperdrive/platform/limits/) · [Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/)

**Workers AI and AI Gateway**
- [AI Gateway logging](https://developers.cloudflare.com/ai-gateway/observability/logging/) · [AI Gateway pricing](https://developers.cloudflare.com/ai-gateway/reference/pricing/) · [Workers AI: clef-flash](https://developers.cloudflare.com/workers-ai/models/clef-flash/) · [Workers AI: whisper-large-v3-turbo](https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/) · [Workers AI data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [Workers AI limits](https://developers.cloudflare.com/workers-ai/platform/limits/) · [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) · [Meta: Llama 3.2 Vision model card](https://github.com/meta-llama/llama-models/blob/main/models/llama3_2/MODEL_CARD_VISION.md)

**Observability, Logpush and Analytics Engine**
- [Analytics Engine limits](https://developers.cloudflare.com/analytics/analytics-engine/limits/) · [Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) · [Observability pricing](https://developers.cloudflare.com/observability/pricing/) · [Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/) · [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)

**Security: WAF, rate limiting, bots, Turnstile**
- [Bot Fight Mode](https://developers.cloudflare.com/bots/get-started/bot-fight-mode/) · [Turnstile mobile implementation](https://developers.cloudflare.com/turnstile/get-started/mobile-implementation/) · [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/) · [WAF custom rules](https://developers.cloudflare.com/waf/custom-rules/) · [WAF rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/) · [Workers rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

**Network, plans, routing, images and billing**
- [deepakness: Cloudflare India routing](https://deepakness.com/blog/cloudflare-india-routing/) · [Cloudflare billing: sales tax (GST)](https://developers.cloudflare.com/billing/understand/sales-tax/) · [Cache Rules](https://developers.cloudflare.com/cache/how-to/cache-rules/) · [Images pricing](https://developers.cloudflare.com/images/pricing/) · [punits.dev: Cloudflare latency India](https://punits.dev/blog/cloudflare-latency-india) · [CEIC: RBI/FBIL USD reference rate](https://www.ceicdata.com/en/india/foreign-exchange-rate-reserve-bank-of-india/foreign-exchange-rate-rbi-reference-rate-us-dollars) · [Cloudflare network map](https://www.cloudflare.com/network/) · [Cloudflare plans](https://www.cloudflare.com/plans/) · [Plans: network and CDN](https://www.cloudflare.com/plans/network-cdn.md) · [Plans: Zero Trust](https://www.cloudflare.com/plans/zero-trust-services/)

**SMS, WhatsApp and VAPT pricing**
- [chatmaxima: WhatsApp pricing India](https://chatmaxima.com/whatsapp-api-pricing/india/) · [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing) · [MSG91 SMS pricing](https://msg91.com/in/pricing/sms) · [productgrowth: SMS OTP cost India](https://productgrowth.in/numbers/sms-otp-cost-india/) · [Qualysec: CERT-In VAPT cost](https://qualysec.com/cert-in-vapt-audit-cost-india/) · [TCSA: VAPT cost 2026](https://www.tcsa.in/resources/vapt-cost-india-2026)

**Data localisation, compliance and policy**
- [Data Localization Suite](https://developers.cloudflare.com/data-localization/) · [DLS product compatibility](https://developers.cloudflare.com/data-localization/compatibility/) · [DLS region support](https://developers.cloudflare.com/data-localization/region-support/) · [GIL GR, 2 May 2016 (GSDC)](https://gil.gujarat.gov.in/Media/GRDocument/gr_dated_02052016-8.pdf) · [PIB: DPDP Rules explainer](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf) · [STQC website quality certification](https://stqc.gov.in/website-quality-certification-0) · [TRAI: advice to senders (DLT)](https://trai.gov.in/advice-to-senders) · [CERT-In Smart City guidelines](https://www.cert-in.org.in/PDF/Guidelines_for_Smart_City_Infrastructure.pdf) · [CERT-In guidelines for government entities (2023)](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf) · [DSCI: DPDP Rules brief](https://www.dsci.in/files/content/knowledge-centre/2025/Insight-Brief-on-DPDP-Rules.pdf) · [MeitY empanelled CSP list (Jul 2026)](https://www.meity.gov.in/static/uploads/2026/07/67d60a5d921f8ee21b41a4aba21d1695.pdf) · [MeitY empanelment application document](https://www.meity.gov.in/static/uploads/2026/07/c3cbbbbe793deb83de3b3d7151aa94c3.pdf) · [Mondaq: DPDP Rules notified](https://www.mondaq.com/india/data-protection/1708164/digital-personal-data-protection-rules-2025-notified)

**Incidents and practitioner reports**
- [18 Nov 2025 outage](https://blog.cloudflare.com/18-november-2025-outage/) · [5 Dec 2025 outage](https://blog.cloudflare.com/5-december-2025-outage/) · [21 Mar 2025 R2 incident](https://blog.cloudflare.com/cloudflare-incident-march-21-2025/) · [6 Feb 2025 R2 incident](https://blog.cloudflare.com/cloudflare-incident-on-february-6-2025/) · [12 Jun 2025 outage](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/) · [Cloudflare post-mortem index](https://blog.cloudflare.com/tag/post-mortem/) · [Sushidata: outgrowing D1](https://sushidata.com/blog/2026/05/19/outgrew-cloudflare-d1-everything-tried-building-solution/)

**Maps and geospatial**
- [Protomaps daily build 20261223](https://build.protomaps.com/20261223.pmtiles) · [Protomaps on Cloudflare](https://docs.protomaps.com/deploy/cloudflare) · [H3 resolution table](https://h3geo.org/docs/core-library/restable/) · [MapLibre GL JS v6.0.0](https://newreleases.io/project/github/maplibre/maplibre-gl-js/release/v6.0.0) · [OSMF Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) · [OSMF tile policy](https://operations.osmfoundation.org/policies/tiles/)

**Browser platform and devices**
- [9to5Google: Chrome drops Android 8/9](https://9to5google.com/2025/06/26/google-chrome-android-versions-no-longer-supported-2025/) · [IETF Idempotency-Key draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) · [Chrome: Background Sync](https://developer.chrome.com/blog/background-sync) · [Workbox Background Sync](https://developer.chrome.com/docs/workbox/modules/workbox-background-sync) · [MDN: Background Synchronization API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API) · [MDN: canvas toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob) · [MDN: capture attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture) · [Google: passkey supported environments](https://developers.google.com/identity/passkeys/supported-environments) · [Google: WebP](https://developers.google.com/speed/webp) · [dontkillmyapp](https://dontkillmyapp.com/) · [chromium-dev: Android 8/9 support](https://groups.google.com/a/chromium.org/g/chromium-dev/c/vEZz0721rUY) · [web.dev: persistent storage](https://web.dev/articles/persistent-storage) · [web.dev: push notifications](https://web.dev/articles/push-notifications-overview) · [web.dev: storage for the web](https://web.dev/articles/storage-for-the-web)

**Application libraries and alternatives**
- [Auth.js](https://authjs.dev/) · [Better Auth: session management](https://better-auth.com/docs/concepts/session-management) · [Better Auth: Cloudflare guide](https://better-auth.com/docs/guides/cloudflare.md) · [Better Auth: phone number plugin](https://better-auth.com/docs/plugins/phone-number) · [Bundlephobia: antd](https://bundlephobia.com/package/antd@6.7.4) · [Bundlephobia: Mantine](https://bundlephobia.com/package/@mantine/core@9.9.1) · [PowerSync overview](https://docs.powersync.com/intro/powersync-overview) · [Firebase pricing](https://firebase.google.com/pricing) · [OpenAuth](https://github.com/anomalyco/openauth) · [wrangler-action releases](https://github.com/cloudflare/wrangler-action/releases) · [PushForge](https://github.com/draphy/pushforge) · [Hono v5.0.0 release](https://github.com/honojs/hono/releases/tag/v5.0.0) · [Replicache (archived)](https://github.com/rocicorp/replicache) · [web-push](https://github.com/web-push-libs/web-push) · [Hono RPC](https://hono.dev/docs/guides/rpc) · [Lucia](https://lucia-auth.com/) · [OpenNext for Cloudflare](https://opennext.js.org/cloudflare) · [Drizzle: connect D1](https://orm.drizzle.team/docs/connect-cloudflare-d1) · [Supabase pricing](https://supabase.com/pricing) · [Tailwind compatibility](https://tailwindcss.com/docs/compatibility) · [TanStack Query mutations](https://tanstack.com/query/latest/docs/framework/react/guides/mutations) · [npm: echarts](https://www.npmjs.com/package/echarts) · [npm: Noto Sans Gujarati](https://www.npmjs.com/package/@fontsource/noto-sans-gujarati) · [npm: kysely-d1](https://www.npmjs.com/package/kysely-d1) · [Prisma: D1](https://www.prisma.io/docs/orm/overview/databases/cloudflare-d1) · [Zero self-hosting](https://zero.rocicorp.dev/docs/self-host)

