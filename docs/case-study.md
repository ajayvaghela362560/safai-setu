# Verify Surat's garbage closures at the beat

## Executive summary

**SMC does not need a new garbage complaint system. It needs the field layer its existing one stops short of.** The Complaint Management System (CMS) already auto-assigns citizen complaints to a Level 1 employee by zone, ward, category and sub-category, escalates on SLA breach and allows two citizen reopens ([SMC CMS workflow PDF, 17 Dec 2026](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf)) (V). An internal "SMC Complaint Analytics v2.1" dashboard already flags compliance marked more than 1 km from the site, audits "filed" complaints and maps recurring 100–500 m hotspot squares ([SMC Complaint Analytics](http://office.suratmunicipal.org/cms/)) (V). Officers already carry the "SMC Employee Connect" Android app ([chrome-stats](https://chrome-stats.com/d/in.smc.ec)) (V). What none of these see is the work below the Level 1 officer. Staff cannot raise a spot themselves. Nothing hands the job down to a Mukadam's gang. A photo and selfie are needed only "wherever required". A complaint closes on the employee's own word, with no supervisor check (V, same PDF). The proposed portal, working name **Safai Setu (સફાઈ સેતુ)** (D), is a task, evidence and verification layer for the zone health chain. It takes CMS and Swachhata complaints in, adds staff reports, CCTV alerts and route misses, hands each job to a beat, and pushes only verified compliance back to the CMS. Accountability is built on tasks, not on tracking people: no new attendance system, no location outside shifts, no automatic wage cuts and an appeal for every rejection. Chandigarh's GPS watches, NMMS photo rules and GHMC's face attendance show the alternative harms workers and corrupts the data ([Undark](https://undark.org/2022/05/02/in-india-digital-snooping-on-sanitation-workers/); [Down To Earth](https://www.downtoearth.org.in/governance/rural-ministry-backtracks-on-digital-first-attendance-system-for-mgnregs-workers-after-misuse-and-manipulation-instances); [Siasat](https://www.siasat.com/hyderabad-fake-attendance-scandal-uncovered-in-ghmc-3046613)) (V). The first rollout is small: about 440 supervisory field users city-wide (E) and one pilot health ward. A one-day Kenpath prototype can show the full Gujarati triage → hand-down → verify loop.

**What exists, and what the portal adds**

| # | SMC today (evidence) | Gap | Safai Setu adds (D) |
|---|---|---|---|
| 1 | Intake channels are website, WhatsApp chatbot, helpline and app; every step starts "the citizen registers" ([CMS PDF](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf)) (V) | No staff-originated channel | Staff spot reports by SI, SSI and Mukadam, pushed to the CMS as complaints |
| 2 | Routing ends at the "Level 1 SMC employee" (V) | No beat or gang hand-down | Roster-based assignment to beat, SSI and Mukadam, with acknowledgement |
| 3 | Photo and selfie "wherever required" (V); GPS checked only after the fact at a 1 km threshold ([Analytics](http://office.suratmunicipal.org/cms/)) (V) | Evidence optional and loose | In-app camera only; before and after photos within about 50 m; server time |
| 4 | "Once the complaint is marked as complied… the complaint is closed" (V) | Self-certified closure | Risk-tiered supervisor verification before compliance reaches the CMS |
| 5 | "Filed check" mines free-text remarks for unjustified filing (V); petition quotes remarks such as "Noted, Filed" ([change.org](https://www.change.org/p/%E0%AA%B8%E0%AB%81%E0%AA%B0%E0%AA%A4-%E0%AA%AE%E0%AA%B9%E0%AA%BE%E0%AA%A8%E0%AA%97%E0%AA%B0%E0%AA%AA%E0%AA%BE%E0%AA%B2%E0%AA%BF%E0%AA%95%E0%AA%BE-%E0%AA%A8%E0%AA%BE-%E0%AA%95%E0%AB%8B%E0%AA%B0%E0%AB%8D%E0%AA%AA%E0%AB%8B%E0%AA%B0%E0%AB%87%E0%AA%9F%E0%AA%B0%E0%AB%8B%E0%AA%A8%E0%AB%87-%E0%AA%A8%E0%AA%BE%E0%AA%97%E0%AA%B0%E0%AA%BF%E0%AA%95%E0%AB%8B-%E0%AA%A8%E0%AB%80-%E0%AA%AB%E0%AA%B0%E0%AA%BF%E0%AA%AF%E0%AA%BE%E0%AA%A6%E0%AB%8B%E0%AA%A8%E0%AA%BE-%E0%AA%93%E0%AA%A8%E0%AA%B2%E0%AA%BE%E0%AA%88%E0%AA%A8-%E0%AA%AA%E0%AB%8B%E0%AA%B0%E0%AB%8D%E0%AA%9F%E0%AA%B2%E0%AA%AE%E0%AA%BE%E0%AA%82-%E0%AA%B8%E0%AA%BE%E0%AA%AE%E0%AB%87%E0%AA%B2-%E0%AA%95%E0%AA%B0%E0%AB%80%E0%AA%8F/u/34543633)) (P) | Reasons are unstructured | Mandatory reason codes plus photo for "filed", transfer and rejection |
| 6 | A clerk keys assignee names and mobiles "sent from the zone" into the CMS ([CM&A Cell RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/02.pdf)) (V) | Master data drifts | Zone-maintained roster and beat master, synced to the CMS assignee table |
| 7 | Swachhata-MoHUA is a parallel channel not named in SMC's workflow (V); no evidence of a sync was found (gap) | Same heap, two tickets, two clocks | Cross-channel duplicate linking; the stricter deadline wins |
| 8 | Corporators' calls go unanswered; a 30 Nov 2026 circular orders officers to inform them of action taken ([The Blunt Times](https://theblunttimes.in/smc-officials-ignore-corporators-calls-chairman-warns-of-action/78258/)) (V) | Corporators outside the loop | Read-only ward view with blurred photos |
| 9 | 300+ more garbage-vulnerable hotspots identified; CCTV at 60–70 ([DeshGujarat, 11 Dec 2026](https://deshgujarat.com/2026/12/11/throw-garbage-on-roads-in-surat-pay-up-to-rs-500/)) (V) | Hotspots treated as tickets | GVP register with an owner, a root cause, interventions and a non-recurrence test |

**Evidence labels**

| Label | Meaning |
|---|---|
| **V** | Verified in a source the research team opened; link inline |
| **S** | Snippet-only: seen in a search result or a page that did not render; unverified |
| **P** | Political or advocacy claim reported in an opened source |
| **A** | Assumption by this report |
| **E** | Estimate; method shown |
| **D** | Design proposal |

Facts are as of 23 December 2026. Gujarati translations of legacy-font SMC PDFs are the research team's own (V for meaning, wording to be checked by a native reader).

---

## 1 Background: SMC already runs a strong complaint stack and a thin field record

### 1.1 City, organisation and money

| Item | Fact | Label |
|---|---|---|
| Area | 461.60 sq km after the June 2020 expansion ([SMC Introduction](https://www.suratmunicipal.gov.in/TheCity/Introduction)) | V |
| Population | SMC estimate 86.02 lakh for 2025 ([SMC Introduction](https://www.suratmunicipal.gov.in/TheCity/Introduction)); the SWM RTI says "more than around 60 lacs" ([SWM RTI main.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf)) | V (sources conflict) |
| Zones | 9: West, Central, North, East-A, East-B, South-A, South-B, South-West, South-East ([SMC Zones](https://www.suratmunicipal.gov.in/Zones/Functions)) | V |
| Election wards | 30 wards × 4 = 120 corporators ([SMC Elected Wings](https://www.suratmunicipal.gov.in/Corporation/ElectedWings)) | V |
| Sanitation geography | 90 sanitation wards and "6500 bits in morning" in 2020, before the merger ([SBM-U Surat presentation](https://sbmurban.org/storage/app/media/pdf/ss/2021/surat.pdf)). The Analytics dashboard carries a `Sanitation_Ward_Boundary.kmz` layer ([Analytics](http://office.suratmunicipal.org/cms/)) | V (current counts unknown) |
| Two arms | Central SWM department under the Medical Officer of Health (SWM) runs D2D contracts, transfer stations, transport, processing and disposal. Zone Health Departments run sweeping, scraping, complaints, nuisance action and attendance control ([SWM RTI](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf); [South Zone B RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/02.pdf)) | V |
| Budget | ₹11,301.74 crore for 2026-27 ([Budget Book](https://www.suratmunicipal.gov.in/Content/Documents/Departments/Accounts/2026-27/BudgetBookGeneralBoard_2026_27.pdf)); SWM line items not found | V / gap |
| IT capacity | Information Systems Department of about 40 staff, about 10 technical officers, building software in-house ([ISD RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Information%20Systems/02.pdf)) | V |
| Rankings | Joint cleanest city with Indore in SS 2023 ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)); 2nd in the Super Swachh League, SS 2025-26 ([Loktej](https://english.loktej.com/article/34582/swachh-survekshan-2025-26--ahmedabad-sanand-pair-tops-the-country--surat-secures-second-place)); the Mayor's stated aim is first place ([DeshGujarat](https://deshgujarat.com/2026/12/11/throw-garbage-on-roads-in-surat-pay-up-to-rs-500/)) | V |

### 1.2 Field operations

| Item | Fact | Label |
|---|---|---|
| Waste | 2,800–3,000 TPD ([SWM RTI](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf)); over 4,000 t at Diwali, with tractors hired to cover vehicle shortages ([DeshGujarat, Oct 2025](https://deshgujarat.com/2025/10/16/surat-civic-body-to-deploy-tractors-for-extra-garbage-collection-during-diwali)) | V |
| Door-to-door (D2D) | Fully outsourced; 3 agencies across 8 D2D zones on 10-year "One Zone One Agency" contracts ([SWM RTI](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf)); 686 vehicles, 1,650 trips, 2,479 MT/day in Sept 2026 ([SWM Statistics](https://suratmunicipal.gov.in/Departments/SolidWasteManagementStatistics)) | V |
| Transfer | 8 refuse transfer stations, each with a mechanical MRF ([SWM RTI](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf)) | V |
| Sweeping | Day sweeping; evening group sweeping on main and commercial roads; night scraping on bridges, flyovers and BRTS by 1,691 workers and 22 machines in 2020 ([SBM-U Surat](https://sbmurban.org/storage/app/media/pdf/ss/2021/surat.pdf)); night scraping on 235 routes in 2026 ([SWM Statistics](https://suratmunicipal.gov.in/Departments/SolidWasteManagementStatistics)) | V |
| Field hours | Health ward office 07:00–11:00 and 14:30–17:30; zone office 10:30–18:10 ([South Zone B RTI 01](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/01.pdf)) | V |
| Hotspots | CCTV at 60–70 garbage-vulnerable hotspots, 300+ more identified, watched 24×7 from the ICCC ([DeshGujarat](https://deshgujarat.com/2026/12/11/throw-garbage-on-roads-in-surat-pay-up-to-rs-500/)) | V |
| Enforcement | Littering fine ₹100 first, ₹500 repeat; ward SIs counsel first; vehicle owners traced from CCTV plates (same source) | V |
| Vehicle tracking | VTS and RFID on D2D vehicles via SMAC ([SBM-U Surat](https://sbmurban.org/storage/app/media/pdf/ss/2021/surat.pdf)); route plans with penalties for missed points ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)) | V |
| Workforce | 6,000+ sanitation and beldar posts vacant, to be filled through contractors; union protest on 24 Sept 2026 ([Garvi Gujarat](https://garvigujarat.co.in/gujarat/news/the-union-strongly-opposes-the-move-by-the-surat-municipal-corporation-to-replace-permanent-recruitment-of-sanitation-workers-with-a-contract-based-system-threatening-to-launch-an-agitation-82285); [IANS](https://www.socialnews.xyz/2026/09/24/surat-smc-employees-protest-over-contractual-recruitment-gallery/)) | V |
| Contract pay | Union says SMC pays contractors ₹19,500 a worker a month while workers get about ₹9,000 (same source) | P |
| Recent failures | 200+ long-serving D2D workers removed by a new contractor, Mar 2026 ([GSTV](https://www.gstv.in/news/gujarat/surat/workers-who-worked-in-garbage-collection-for-15-years-in-surat-were-released)); creek waste dumped near an SMC office and schools, Jul 2026 ([Gujarat Samachar](https://english.gujaratsamachar.com/news/surat/garbage-dumped-near-smc-office-and-schools-after-udhna-creek-cleaning-raises-concerns-91578295619)); Khajod dump fire for 10 days, Apr 2026 ([DeshGujarat](https://deshgujarat.com/2026/04/07/fire-at-khajod-dumping-site-in-surat-rages-for-10-days-residents-threaten-poll-boycott/)) | V |

### 1.3 Complaint and staff systems already in place

| System | What it does today | Label |
|---|---|---|
| CMS workflow | Citizen registers via website, WhatsApp chatbot, helpline or app. Auto-assigned to Level 1 by zone, ward, category and sub-category. L1 files it (outside SMC or a suggestion), transfers it by hand, or complies with photo and selfie "wherever required". Escalates on SLA breach. Closes when the employee marks it complied. Citizen may reopen twice, to L2 and then L3 ([CMS PDF](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf)) | V |
| Volume | "Around 1 lakh complaints" a year ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)); "over 1.70" lakh a year ([Patel 2022](https://registration.geospatialworld.net/index/media/2022/geosmartindia/presentation/Disruptive-Technology-Enabling-Smart-Cities-Jigar_H_Patel.pdf)). Sanitation share unpublished | V (conflict) |
| SLA store | Hours per sub-category in `ComplaintMaster.Duration`; values not published ([Analytics](http://office.suratmunicipal.org/cms/)) | V |
| Published limits | 2012 Central Zone charter: 24 h "Red Card" for garbage heaps and dead animals; 48 h "White Card" for sweeping not done and public toilets ([Central Zone Charter](https://www.suratmunicipal.gov.in/Content/Documents/Downloads/CitizenCharter/cz_citizen_charter.pdf)). Zone RTI: resolve health complaints "within 24/48 hours" ([South Zone B RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/02.pdf)). No current SWM charter exists ([Charter index](https://www.suratmunicipal.gov.in/Downloads/CitizenCharter)) | V |
| Analytics v2.1 | Same login as the CMS back office, granted by ISD. Tabs: Overview, Complaint map, Officers, Reopen & escalation, Citizen feedback, Filed check, Review meeting. Pendency age buckets 0–2/3–7/8–15/16+ days; officer sort by "closures far from site"; filing rate against the city rate per sub-category; hotspot squares of ~100, 250 and 500 m; weekly UD&UHD review pack; red-amber-green thresholds ([Analytics](http://office.suratmunicipal.org/cms/)) | V |
| Back office | A 9-person cell ([CM&A Cell RTI 09](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/09.pdf)). Clerks key in phone and WhatsApp complaints, route "Other" by hand, maintain the assignee master, prepare the weekly Health-Engineering meeting chaired by the Commissioner, and phone officers about complaints pending over a month ([CM&A Cell RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/02.pdf)) | V |
| Employee Connect | Android app `in.smc.ec`, "the internal application for the employees of SMC", updated 2 Dec 2026, 72,149 downloads ([chrome-stats](https://chrome-stats.com/d/in.smc.ec)); used for COVID door-to-door surveys ([Patel 2022](https://registration.geospatialworld.net/index/media/2022/geosmartindia/presentation/Disruptive-Technology-Enabling-Smart-Cities-Jigar_H_Patel.pdf)) | V |
| Employee Connect features | View assigned complaints, mark compliance, transfer, attendance. Reviews: absence reasons entered one employee at a time, no Android 6, login failures ([Play Store](https://play.google.com/store/apps/details?id=in.smc.ec&hl=en_IN); [data.gov.in](https://community.data.gov.in/?p=109230); [AppBrain](https://www.appbrain.com/app/smc-employee-connect/in.smc.ec)) | S |
| ICCC / SMAC | Since 2016, about 50 staff and about 3,300 CCTVs in 2024 ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)); 2,100+ bins and vehicles on RFID and GPS, and biometric attendance of sanitation workers ([NITI, self-reported](https://frontiertech.niti.gov.in/story/cleaner-cities-healthier-lives-how-surats-iccc-is-advancing-urban-sanitation-and-public-health/)) | V |
| Attendance | 2026 tender for 100 face, finger and card devices that push data by SIM to a central server ([tender 15043](https://www.suratmunicipal.gov.in/Contents/News/15043.pdf)) | V |
| Swachhata-MoHUA | Field official uploads a photo as proof; SLAs of 8–48 hours; counts in Swachh Survekshan ([SBM-U](https://sbmurban.org/digital-innovations)). The SBM-Engineer app added geo-location validation in Oct 2025 and a photo timestamp later ([App Store](https://apps.apple.com/gm/app/sbm-engineer/id1602100694)) | V |
| Swachhata SLAs | 12 h for garbage dump, sweeping not done, dustbins and vehicle not arrived; 48 h for dead animals; 7-day reopen window ([sbmurban.org](https://sbmurban.org/swachhtha-app)) | S |

### 1.4 The sanitation chain the portal must serve

| Designation (Gujarati, from RTI) | Duty in the RTI disclosure | South Zone B count | Label |
|---|---|---|---|
| Deputy Health Officer (નાયબ આરોગ્ય અધિકારી) | Heads the zone's health ward offices; attendance control; SWM collection; resolve complaints in 24/48 h | 1 | V |
| Chief Sanitary Inspector (મુખ્ય આરોગ્ય નિરીક્ષક) | Same zone duties plus supervision of subordinates | 2 | V |
| Sanitary (Health) Inspector (આરોગ્ય નિરીક્ષક) | Ward work through unit staff; supervises night scraping; attendance control; penal action; CMS entry and resolution | ~8 | V |
| Assistant Health Inspector / SSI (મદદનીશ આરોગ્ય નિરીક્ષક) | Takes work from workers; work and attendance control | 27 | V |
| Mukadam (મુકાદમ) | Field cleaning, scraping, brushing; gets "effective work" from kamdars | 11 | V |
| Safai Kamdar | Lifts garbage and sweeps "as per the instructions of the superior officer" | 289 | V |

Sources: [South Zone B RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/02.pdf) (duties) and [RTI 10](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/10.pdf) (counts are the research team's count of the named-staff list).

**Ratios and user base (E).** In South Zone B one Mukadam leads about 26 kamdars (289 ÷ 11). One SI oversees 3–4 SSIs and about 36 kamdars (27 ÷ 8, 289 ÷ 8). Multiplying South Zone B by nine zones gives about **440 supervisory field users** (9 + 18 + 72 + 243 + 99). The sweeper count lies between 2,600 (South Zone B × 9) and 6,500+ (the 2020 beat count). Zones differ, so treat these as planning ranges.

### 1.5 Unknowns that Phase 0 must close

| Unknown | Why it matters | How to close it (D) |
|---|---|---|
| SLA hours for each sanitation sub-category | Every timer depends on them | ISD export of `ComplaintMaster` |
| Designations at L1, L2, L3 for sanitation | Routing and the escalation ladder | CM&A Cell assignee master |
| Reopen window (48 h is S only) | When closure becomes final | CMS configuration |
| Sanitation share of complaints; filed, reopen and far-from-site rates | Baseline for every KPI | Analytics v2.1 export, 12 months |
| Employee Connect screens, photo rules and API | Integration route | ISD walkthrough |
| Whether Swachhata complaints sync to the CMS | Dedupe design. The 2022 ICCC observatory lists "Swachh Bharat Mission complaints" as an integrated feed ([Patel 2022](https://registration.geospatialworld.net/index/media/2022/geosmartindia/presentation/Disruptive-Technology-Enabling-Smart-Cities-Jigar_H_Patel.pdf)) (V); CMS-level sync unconfirmed | ISD and SBM nodal officer |
| Current beats and whether beat polygons exist | Hand-down | Zone health offices; the KMZ layer |
| Smartphone ownership; permanent vs contract sweepers | Device plan; who consents and owns data | Survey in the pilot ward |

---

## 1b Problem statement: the system knows who owns a complaint, not who cleaned the spot

| Level | How it works today | Pain points (evidence) | Gap the CMS leaves | Opportunity (D) |
|---|---|---|---|---|
| **HQ**: Commissioner review, CM&A Cell, MoH (SWM), ISD | Weekly Commissioner-chaired Health-Engineering meeting fed by clerk statements; clerks phone officers on pendency over a month ([RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/02.pdf)) (V). Analytics v2.1 already shows pendency, reopen and filing outliers (V) | Audits of filing and far-from-site closure are after the fact (V). Surat was named in 2017 among cities that fudged Swachhata complaint counts ([The Quint](https://www.thequint.com/news/india/not-so-clean-ahmedabad-surat-mumbai-cheat-to-top-swachh-bharat-app-ranking-fake-complaints-irregularities)) (V). IT staff warn counts do not measure quality ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)) (V) | No evidence of work below L1; no verified-closure data | Feed Analytics v2.1 and the review pack with verified closures, recurrence and hand-down times. Do not rebuild pendency analytics |
| **Zone**: Deputy Health Officer | Supervises health ward offices; attendance control; monthly night-scraping checks (V) | Assignee lists go to an HQ clerk (V), so routing drifts with postings and leave (A). Officers' phones "not reachable" for corporators ([Blunt Times](https://theblunttimes.in/smc-officials-ignore-corporators-calls-chairman-warns-of-action/78258/)) (V) | No zone-owned roster; no hotspot lifecycle | Roster owned by the zone and synced to the CMS; GVP register; corporator view |
| **Ward**: CSI and SI | Enter and resolve CMS complaints in 24/48 h (V); counsel and fine litterers (V) | Closure is self-certified (V). Phone and WhatsApp complaints often lack coordinates; the map counts "only complaints with a location (mostly from the mobile app)" (V). Transfers are manual (V) | No hand-down channel; no verification step; no structured reasons | Priority inbox; hand-down; verification queue; reason codes |
| **SSI and Mukadam** | Take work from workers and keep "work and attendance control" (V); instructions pass by phone or in person (A) | No task record, so there is no proof of work and disputes come later (A). A citizen review describes a 50–100 m trail marked "resolved" with most garbage left ([Play Store](https://play.google.com/store/apps/details?id=in.smc)) (S) | Not in the CMS at all | Task cards with before and after photos; acknowledgement replaces the phone call |
| **Safai Kamdar** | 7 AM muster with a paper sheet in 2016; workers "often found missing" though marked present ([Business Standard](https://www.business-standard.com/article/pti-stories/smc-to-use-app-to-monitor-sanitation-workers-116111700484_1.html)) (S) | Contractualisation, dismissals and unpaid wages (V, §1.2; [Newslaundry](https://www.newslaundry.com/2025/01/27/no-social-security-paid-less-than-minimum-wage-tribal-workers-toil-to-keep-gujarats-cities-clean)) | Excluded; any tracking risks surveillance harm | App optional; welfare features (PPE, injury); no tracking |
| **Contractor** (D2D, RTS) | GPS route plans with penalties (V); VTS and RFID (V) | A D2D crew once padded weight with sand when only weight was checked ([DNA, old](https://www.dnaindia.com/india/report-now-garbage-scam-unearthed-in-surat-1288145)) (S). Collection gaps create blackspots elsewhere ([The News Minute](https://www.thenewsminute.com/karnataka/waste-in-bengaluru-whats-creating-all-those-garbage-blackspots)) (S) | Deficiencies not tied to evidence | Route-miss alerts become tasks; deficiency records with photo and GPS |

**The core problem in one line.** SMC can say which officer owns a complaint and how late it is. It cannot say which gang cleaned the spot, whether a second person checked, or whether the spot stayed clean. That is the record Safai Setu creates (D).

---

## 2 Personas: seven people, one chain of custody for a dirty street

No primary user research with SMC staff was possible. Roles, duties and office hours come from SMC's RTI disclosures (V). Names, ages, habits and quotes are fictional composites (A); quotes are illustrative, not real. Times are labelled V where a source gives them and A where they are assumed. Validate every persona in five contextual interviews per role during Phase 0 (D).

### P1 Rakesh Patel, Sanitary Inspector, health ward office (primary user)

| Attribute | Detail |
|---|---|
| Scope | One health ward; 3–4 SSIs; about 36 kamdars (E, §1.4) |
| Goals | Clear CMS complaints inside 24/48 h (V duty); keep reopens and audit flags down; defend his ward in zone review |
| Routine | 07:00 health ward office opens (V). 07:00–11:00 rounds, counselling litterers, CMS work on Employee Connect (A). 11:00–14:30 break and travel (A). 14:30–17:30 office session: compliance, letters, nuisance notices (V hours, A tasks). Some nights: night-scraping supervision (V duty) |
| Devices | Personal Android phone with Employee Connect (A; app is Android-only, S); shared office desktop (A) |
| Digital comfort | Medium: uses WhatsApp, Employee Connect and phone calls daily (A) |
| Pain points | Instructions to Mukadams go by phone with no record (A). Complaints arrive without a pin (V). He signs off work he did not see (V, self-certified closure). The "Filed check" may flag him for filings he cannot document (V tab exists) |
| Wants | One list sorted by urgency; one tap to hand a job to a beat; photo proof he can trust; reasons he can pick, not type |
| Quote (illustrative) | "If the app shows me the before and after side by side, I can close ten in the time I now spend calling three Mukadams." |

### P2 Nilesh Chauhan, Sanitary Sub-Inspector (Assistant Health Inspector)

| Attribute | Detail |
|---|---|
| Scope | Several beats in one ward; 2–3 Mukadams (E) |
| Goals | Get every beat swept by 11:00; catch heaps before citizens complain; spend less time at the office |
| Routine | 07:00 muster at beat points (A; 2016 muster was 7 AM, S). 07:30–11:00 beat walk, spot checks (A). 14:30–17:30 evening group sweeping on main roads (V stream, A timing) |
| Devices | Entry-level Android phone, often low on storage (A; ASHABot devices ran out of storage, [arXiv](https://arxiv.org/html/2409.10913v3), V) |
| Digital comfort | Medium; prefers taps and voice to typing Gujarati (A) |
| Pain points | Sees a heap on his walk but has no staff channel to log it (V gap). Verifying a Mukadam's work means walking back (A) |
| Wants | "Report spot" in three taps; verify low-risk closures from photos; work offline in lanes with weak signal |
| Quote (illustrative) | "I see the garbage first. Why should a citizen have to complain before it counts?" |

### P3 Ramilaben Solanki, Mukadam

| Attribute | Detail |
|---|---|
| Scope | One gang of about 26 kamdars (E); 2–4 beats (A) |
| Goals | Finish the day's beats; avoid being blamed for heaps outside her beat; get vehicle support for big piles |
| Routine | 07:00 gang muster (A). 07:15–11:00 sweeping and lifting. 14:30–17:30 second shift or evening sweeping (A) |
| Devices | Personal low-cost Android phone, prepaid data (A) |
| Digital comfort | Low to medium; reads Gujarati, rarely types (A) |
| Pain points | Gets jobs by phone with no detail. Has no way to say "this needs a JCB" or "this is private land" except by calling back (A) |
| Wants | Big photo of the spot, distance, deadline; one button to accept; a reason list for "cannot do"; proof her gang did the work |
| Quote (illustrative) | "Give me the photo and the place. Don't give me a form." |

### P4 Kantaben Rathod, Safai Kamdar (contract)

| Attribute | Detail |
|---|---|
| Scope | One sweeping beat; employed through a contractor (A; SMC is moving to contract hiring, V) |
| Goals | Be paid on time and in full; not be blamed for others' dumping; stay safe |
| Routine | 07:00–11:00 morning beat; 14:30–17:30 second session (A, aligned to V ward-office hours) |
| Devices | Feature phone or shared smartphone, or none (A; AP staff objected that many lack smartphones, [ThePrint](https://theprint.in/india/governance/efficiency-vs-privacy-threat-andhra-govt-employees-spar-over-facial-recognition-attendance-app/1352076), S) |
| Digital comfort | Low (A) |
| Pain points | Wage risk; workers in Surat reported months without pay ([Newslaundry](https://www.newslaundry.com/2025/01/27/no-social-security-paid-less-than-minimum-wage-tribal-workers-toil-to-keep-gujarats-cities-clean)) (V). Tracking tools elsewhere marked working people absent ([Undark](https://undark.org/2022/05/02/in-india-digital-snooping-on-sanitation-workers/)) (V) |
| Wants | Nothing that watches her. A way to report an injury or ask for gloves. Credit for her gang's verified work |
| Design stance (D) | Not a required user. Work is recorded at gang level by the Mukadam. An optional app offers welfare features only |

### P5 Dr Meena Shah, Deputy Health Officer, zone

| Attribute | Detail |
|---|---|
| Scope | All health ward offices in one zone; about 1 DHO, 2 CSIs, 8 SIs, 27 SSIs per zone (V, South Zone B) |
| Goals | Zone pendency inside the red-amber-green limits (V thresholds); fewer reopens; visible GVP progress before Swachh Survekshan |
| Routine | 10:30–18:10 zone office (V). Morning calls with SIs (A). Weekly material for the Commissioner's Health-Engineering review (V meeting). Monthly night-scraping inspection (V duty) |
| Devices | Desktop and smartphone (A) |
| Digital comfort | High (A) |
| Pain points | Sees officer pendency but not gang-level work (V gap). Corporators complain they cannot reach her officers (V) |
| Wants | One zone view; hotspot recurrence; who verified what; a weekly export that drops into the review pack |
| Quote (illustrative) | "The dashboard tells me a complaint is late. It does not tell me why." |

### P6 Jignesh Mistry, First-grade clerk, Complaint Management & Analysis Cell (HQ)

| Attribute | Detail |
|---|---|
| Scope | City-wide assignee master; weekly statements (V duties) |
| Goals | Keep routing right; prepare the weekly pack fast; chase fewer officers by phone |
| Routine | Office hours (A). Updates officer names and mobiles "sent from the zone" (V). Prepares weekly Health-Engineering statements (V). Phones officers with complaints pending over a month (V) |
| Devices | Desktop (A) |
| Digital comfort | High in the CMS back office (A) |
| Pain points | Lists from zones arrive late and stale (A). Phoning is the only escalation for chronic cases (V) |
| Wants | Zones update their own rosters; changes sync to the CMS; the weekly pack includes verified-closure figures automatically |

### P7 Imran Shaikh, D2D agency zone supervisor (contractor)

| Attribute | Detail |
|---|---|
| Scope | One D2D zone's vehicles and crews (V: 3 agencies, 8 D2D zones) |
| Goals | Avoid route-miss penalties; dispute unfair ones with evidence |
| Routine | Early-morning dispatch; tracks vehicles on GPS (A); handles agency helpline calls (V: helplines listed in the RTI) |
| Devices | Smartphone and laptop (A) |
| Pain points | Penalties without shared evidence (A). Blamed for heaps outside the D2D scope (A; Bengaluru contractors said rules on blackspot clearance were "not clear", S) |
| Wants | See only his zone's route-miss tasks; respond with photo and GPS; see the deficiency record before a penalty |

---

## 2b Role-based access: permissions follow the RTI chain, and sight follows the beat

Every cell is a design proposal (D). "Own" = items assigned to the user. "Beat", "ward", "cluster", "zone" and "city" give the data scope.

### Permission matrix

| Permission | Kamdar (optional) | Mukadam | SSI | SI | CSI | DHO (zone) | HQ (MoH SWM, CM&A) | ICCC operator | Contractor supervisor | Corporator | Vigilance / audit | ISD admin |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Create spot report | — | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ (CCTV alert) | — | — | — | — |
| View tasks | — | Own | Beat | Ward | Cluster | Zone | City | City alerts | Own contract | Ward, aggregate | City, read-only | Config only |
| Accept or decline task (with reason) | — | ✓ | ✓ | — | — | — | — | — | ✓ (route-miss) | — | — | — |
| Capture before and after photos | — | ✓ | ✓ | ✓ | ✓ | — | — | — | ✓ (own deficiency) | — | — | — |
| Triage, set priority, file or transfer | — | — | — | ✓ | ✓ | ✓ | — | — | — | — | — | — |
| Assign or re-assign to beat | — | — | ✓ (within beats) | ✓ | ✓ | ✓ | — | — | — | — | — | — |
| Verify: approve or return | — | — | ✓ (low risk) | ✓ | ✓ | ✓ | — | — | — | — | — | — |
| Decide appeals (second reviewer) | — | — | — | ✓ (not own verdict) | ✓ | ✓ | — | — | — | — | — | — |
| Confirm or undo duplicate merge | — | — | — | ✓ | ✓ | ✓ | — | — | — | — | — | — |
| Edit roster and beat master | — | — | — | Propose | ✓ | ✓ (approve) | View | — | — | — | — | ✓ |
| Edit GVP register | — | — | Propose | ✓ | ✓ | ✓ | View | Link camera | — | View | View | — |
| View original (unblurred) photos | — | Own | Beat | Ward | Cluster | Zone (logged) | Logged, by reason | Own alerts | Own | — | Logged | — |
| View named individual performance | Self | Self, own gang | Own beats | Own ward | Cluster | Zone | — (aggregates) | — | Own crews | — | Case-based, logged | — |
| Raise an appeal | ✓ | ✓ | ✓ | ✓ | — | — | — | — | ✓ | — | — | — |
| Export data | — | — | — | Ward CSV | Cluster | Zone | City | — | Own | — | City | — |
| Configure SLA, categories, reason codes | — | — | — | — | — | Propose | ✓ (approve) | — | — | — | — | ✓ |
| View audit log | — | — | — | Own ward | Cluster | Zone | City | — | — | — | ✓ | ✓ |
| Welfare: PPE request, injury report | ✓ | ✓ | ✓ | — | — | — | — | — | — | — | — | — |

### Data visibility rules

| Rule | Detail (D) | Basis |
|---|---|---|
| Geography scope | Scope comes from the roster: beat → health ward → CSI cluster → zone → city | Chain in [South Zone B RTI 03](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/03.pdf) (V) |
| Corporators | Election-ward aggregates and blurred photos only; no worker names, no originals; a "request update" button that logs a note to the SI | Circular to inform corporators ([Blunt Times](https://theblunttimes.in/smc-officials-ignore-corporators-calls-chairman-warns-of-action/78258/)) (V); petition (P) |
| Contractors | Only tasks tagged to their contract and D2D zone | One Zone One Agency (V) |
| HQ | City aggregates by default; named individuals only on an audit case with a reason | Worker-monitoring principles, §7b |
| Original photos | Every view of an unblurred original is logged with user and reason | DPDP Rule 6 access control and logs ([Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)) (V) |
| Separation of duty | Nobody verifies a task they executed, or decides an appeal against their own verdict | Gurugram and Telangana frauds were self-certified ([Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/think-ai-can-hide-the-truth-how-2-gurugram-municipal-workers-lost-their-jobs-over-digital-fraud-540865-2026-07-03)) (V) |
| Users edit own permissions | Never | FixMyStreet Pro rule ([manual](https://fixmystreet.org/pro-manual/print/)) (V) |

---

## 3 End-to-end workflow: six sources, one task, two people per closure

The CMS stays the system of record for citizen complaints (D). Safai Setu holds the work order, the evidence and the verdict, and returns compliance to the CMS. Every step below is a design proposal (D) unless labelled.

```mermaid
flowchart TD
  subgraph SRC["Sources"]
    S1["CMS citizen complaint, imported by complaint number or API"]
    S2["Swachhata-MoHUA complaint, imported"]
    S3["Staff spot report: SI, SSI or Mukadam"]
    S4["ICCC CCTV dumping alert at a GVP"]
    S5["D2D route-miss from vehicle tracking"]
    S6["GVP daily check falls due"]
  end
  S1 --> N["Normalise: category, pin, photos, source deadline"]
  S2 --> N
  S3 --> N
  S4 --> N
  S5 --> N
  S6 --> N
  N --> D{"Open task within 50 m, same category, last 72 h?"}
  D -->|"Yes"| DM["Suggest merge; SI confirms; records linked"]
  D -->|"No"| T["SI triage: priority, deadline = strictest source clock"]
  DM --> T
  T --> V{"SMC sanitation work and actionable?"}
  V -->|"No"| F["File or transfer with reason code and photo; SI approves"]
  V -->|"Yes"| A["Roster lookup: beat, SSI, Mukadam"]
  A --> K{"Mukadam accepts?"}
  K -->|"Declines with reason"| RR["Re-route: other beat, vehicle or JCB, central SWM, enforcement"]
  RR --> A
  K -->|"Accepts"| B["Before photo in app: GPS, server time, hash"]
  B --> C["Gang cleans the spot"]
  C --> AF["After photo in app, same viewpoint, within 50 m"]
  AF --> AC["Automatic checks: distance, time gap, hash reuse, upload lag, AI hint"]
  AC --> R{"Risk tier"}
  R -->|"Low"| VS["SSI verifies from photos"]
  R -->|"Medium or high"| VI["SI verifies; site visit if high or audited"]
  VS --> J{"Verifier decision"}
  VI --> J
  J -->|"Return with reason"| RT["Back to Mukadam; appeal possible"]
  RT --> B
  J -->|"Approve"| CL["Task verified; compliance and photos pushed to CMS"]
  CL --> CZ["CMS notifies citizen; CMS feedback call"]
  CZ -->|"Citizen reopens"| T
  CL --> G["Update GVP history, recurrence counter, KPIs"]
```

**Why this shape (evidence).** Closing the work order should close the request only after checks pass, as SeeClickFix and FixMyStreet Pro link a staff work layer to a public request layer ([CivicPlus](https://www.civicplus.help/seeclickfix/docs/seeclickfix-connect-for-cityworks)) (S); ([FixMyStreet Pro manual](https://fixmystreet.org/pro-manual/print/)) (V). Separation of executor and verifier answers the Gurugram case, where an Assistant Sanitary Inspector closed an unattended complaint with an AI-edited photo, caught only by a field inspection ([Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/think-ai-can-hide-the-truth-how-2-gurugram-municipal-workers-lost-their-jobs-over-digital-fraud-540865-2026-07-03)) (V).

### Integration with the CMS: three routes, cheapest first

| Route | How it works (D) | Needs | Phase |
|---|---|---|---|
| R1 Manual link | SI types or scans the CMS complaint number; Safai Setu shows it; after verification the SI marks compliance in Employee Connect, pasting the Safai Setu task ID and attaching the verified after photo | Nothing from ISD | MVP pilot |
| R2 Batch | Nightly CMS export of open sanitation complaints for the pilot ward; compliance file returned for ISD import | ISD export job | Phase 2 |
| R3 API | Read new complaints; write compliance, photos, GPS and reason codes; sync the assignee master | ISD API work; the in-house CMS makes this feasible (A) | Phase 2–3 |

---

## 3b Task state model: every clock labelled

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Merged: duplicate confirmed by SI
    New --> Triaged: SI triage within 2 working h (A)
    Triaged --> Filed: invalid, reason code and photo, SI approves
    Triaged --> Transferred: other department or zone, reason code
    Transferred --> New: receiving ward
    Triaged --> Assigned: roster finds beat
    Assigned --> Acknowledged: Mukadam accepts within 30 min in shift (A)
    Assigned --> Assigned: declined with reason and re-routed
    Acknowledged --> InProgress: before photo in app
    InProgress --> Submitted: after photo in app
    Submitted --> UnderVerification: automatic checks run
    UnderVerification --> Verified: approved within 4 working h (A)
    UnderVerification --> Returned: returned with reason
    Returned --> InProgress: redo
    Returned --> Appeal: appeal within 3 working days (A)
    Appeal --> Verified: upheld by second reviewer within 3 working days (A)
    Appeal --> InProgress: dismissed with reason
    Verified --> Closed: compliance sent to CMS
    Closed --> Reopened: citizen reopens in CMS within 48 h (S)
    Reopened --> Triaged: CMS routes to L2 then L3 (V)
    Closed --> [*]
    Merged --> [*]
    Filed --> [*]
    note right of Assigned : Deadline P1 24 h (V) P2 48 h (V) Swachhata 12 h (S)
```

### Deadlines by category

| Category | Default deadline | Label | Rule (D) |
|---|---|---|---|
| Garbage heap removal; dead animal | 24 h | V ([2012 charter](https://www.suratmunicipal.gov.in/Content/Documents/Downloads/CitizenCharter/cz_citizen_charter.pdf)) | P1. Use the CMS sub-category value once exported |
| Sweeping not done; public toilet cleaning | 48 h | V (same) | P2 |
| Same spot also on Swachhata (garbage dump, sweeping) | 12 h | S ([sbmurban.org](https://sbmurban.org/swachhtha-app)) | Strictest clock wins |
| Dead animal on Swachhata | 48 h | S | — |
| CMS sub-category SLA | Unknown hours, stored per sub-category | V exists, values unknown | Master value overrides defaults |
| Staff spot report | P1 24 h, P2 48 h | A | Same as citizen categories |
| GVP daily check | Clean and status uploaded by 09:00 | D (GHMC precedent: [Telangana Today](https://telanganatoday.com/ghmc-adopts-new-approach-to-eliminate-garbage-vulnerable-points), V) | Missed check opens a P1 task |
| ICCC CCTV alert | Action within 2 h in shift | A | — |

### Escalation ladder (internal to Safai Setu; the CMS keeps its own)

| Trigger | Notified | Label |
|---|---|---|
| Not acknowledged 30 min into shift | SSI | A |
| 75% of deadline used | SI and Mukadam (amber) | A |
| 100% of deadline | CSI, in step with CMS escalation to "higher level" | D; CMS escalation V |
| Deadline + 24 h | Deputy Health Officer | D; mirrors L2→L3 after 24 h (S, [data.gov.in](https://community.data.gov.in/?p=109230)) |
| Pending 7 days | Zone review list | A |
| Pending over a month | HQ statement for the Commissioner's weekly meeting | V practice ([RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/02.pdf)) |
| Returned twice | Mandatory SI site visit | D |
| Transferred twice | CSI decides ownership | D |
| Not verified in 8 working h | CSI verifies | A |

---

## 4 Feature matrix: twenty "musts" make the pilot; surveillance is a "won't"

All rows are design proposals (D). MoSCoW: M must, S should, C could, W won't. Phases: MVP (pilot ward, months 0–3), P2 (one zone, 4–9), P3 (city, 10–18).

| Module | Feature | Why (evidence) | MoSCoW | Phase |
|---|---|---|---|---|
| Intake | Staff spot report: photo, pin, category, severity | No staff channel in the CMS (V) | M | MVP |
| Intake | Import a CMS complaint by number (route R1) | CMS stays system of record (V) | M | MVP |
| Intake | Swachhata import and link | Parallel channel (V); SS scoring (V) | S | P2 |
| Intake | ICCC CCTV alert to task | 60–70 GVP cameras, 300+ planned (V) | S | P2 |
| Intake | D2D route-miss to task | VTS and route penalties exist (V) | C | P3 |
| Intake | Gujarati voice remark, 30 s cap, transcript confirmed | ~19% WER ([SraVaani](https://arxiv.org/abs/2608.08235), V) | S | P2 (MVP mocked) |
| Triage | Location, category and time duplicate suggestion | FixMyStreet duplicate prompts (V) | M | MVP |
| Triage | Image near-duplicate check (perceptual hash) | NMMS reused photos (V) | S | P2 |
| Triage | Priority rule; strictest deadline | Two clocks for one heap (V/S) | M | MVP |
| Triage | Reason codes for file, transfer, decline | Free-text "Filed" remarks (V/P) | M | MVP |
| Triage | AI category and severity suggestion | GVP model mAP@50 0.91 on Telangana data ([arXiv](https://arxiv.org/abs/2511.07325), V) | C | P2 |
| Roster | Beat master (list in MVP, polygons later) | Sanitation-ward KMZ exists (V) | M | MVP |
| Roster | Zone-maintained roster synced to CMS assignees | Clerk-keyed master (V) | M roster, S sync | MVP, P2 |
| Roster | Read-only muster import to show who is present | Biometric devices exist (V) | C | P3 |
| Roster | New attendance capture of any kind | Duplicates biometric system; harms (V) | W | — |
| Assign | Hand-down to Mukadam with accept or decline | No beat routing (V) | M | MVP |
| Assign | Bulk assign and shortlists | FixMyStreet Pro (V) | S | P2 |
| Evidence | In-app camera only; no gallery | Gurugram AI-edited photo (V) | M | MVP |
| Evidence | After photo within 50 m of before; accuracy circle | Phone GPS error 5–8.5 m ([study](https://edisciplinas.usp.br/mod/resource/view.php?id=4353254), S) | M | MVP |
| Evidence | Ghost overlay of the before photo | Same-viewpoint check (D) | S | MVP basic, P2 full |
| Evidence | Offline queue with visible sync state | Android offline-first ([docs](https://developer.android.com/topic/architecture/data-layer/offline-first), V) | M | MVP |
| Evidence | Server checks: time gap, hash reuse, upload lag | NMMS misuse list (V) | M | MVP |
| Evidence | Mock-location and app-integrity flags | "Fly GPS" spoofing (V) | S | P2 |
| Verify | Risk-tiered queue, before and after side by side | Self-certified closure (V) | M | MVP |
| Verify | Approve, return with reason, escalate | Kenpath brief; human decides | M | MVP |
| Verify | Random audit sample, at least 20 per CSI a month | Telangana fix ([Telangana Today](https://telanganatoday.com/panchayat-secretaries-mark-attendance-with-cms-photos-shirtless-selfies-on-facial-recognition-app), V) | S | P2 |
| Verify | Appeal with a second reviewer | NMMS: workers cannot see rejections (S) | M | MVP |
| Verify | AI closure decision | AI accuracy unknown on Surat images | W | — |
| Escalate | Timers and ladder (§3b) | CMS escalates only on its clock (V) | M | MVP |
| Notify | In-app alerts | — | M | MVP |
| Notify | SMS or WhatsApp to staff; daily digest | Phone-call culture (V) | S | P2 |
| Hotspots | GVP register with owner and recurrence counter | 300+ GVPs (V) | M | MVP |
| Hotspots | Root cause, interventions, "transformed" after 30 clean days | GHMC recurrence ([Hans India](https://www.thehansindia.com/posts/index/Telangana/2016-10-14/Tall-claims-dumped/258592), S) | S | P2 |
| Enforce | Counsel, ₹100, ₹500 log with repeat-offender lookup | SMC fines (V) | S | P2 |
| Contract | Deficiency records with photo and GPS | Penalties exist (V) | S | P2 |
| Contract | Daily contract KPI report | Chennai draft ([TNIDB](https://tnidb.tn.gov.in/media/filer_public/cb/ea/cbea4c13-a9e0-4ed8-8ffb-cb6bc504fe01/vol_iia_dca_pkgii_21062019.pdf), V) | C | P3 |
| Report | SI and DHO dashboards | — | M | MVP |
| Report | Other role dashboards; weekly review-pack export | Weekly meeting (V) | S | P2 |
| Report | Corporator read-only ward view | Circular (V); petition (P) | S | P2 |
| Report | Link or embed Analytics v2.1 for citizen pendency | Already built (V) | S | P2 |
| Govern | Append-only history and audit log | RTI records ([RTI Act](https://cic.gov.in/sites/default/files/RTI-Act_English.pdf), V) | M | MVP |
| Govern | Gujarati-first UI, English toggle | Field staff language (A) | M | MVP |
| Govern | Gujarati data notice: what is collected, when, who sees it | Workers "never told" (V, Undark) | M | MVP |
| Govern | Blurred photo derivatives; retention jobs | §7b | S | P2 |
| Welfare | PPE request and injury report | 65% lacked protective gear across three Gujarat cities (V, [Newslaundry](https://www.newslaundry.com/2025/01/27/no-social-security-paid-less-than-minimum-wage-tribal-workers-toil-to-keep-gujarats-cities-clean)) | S | P2 |
| Won't | Continuous GPS, wearables, microphone access, automatic pay deductions, public ratings of named workers | §7b | W | — |

---

## 4b Dashboards per role: show the next action first, the ranking last

All rows are D. Rates, not raw counts, drive comparisons, because counts reflect how "vigilant" an area is ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)) (V).

| Role | Widgets | Key metrics | Filters | Refresh |
|---|---|---|---|---|
| Mukadam (field home) | Today's tasks sorted by deadline; returned tasks; outbox | Due today; overdue; awaiting verification | Beat | On open and on sync |
| SSI | Beat map; tasks awaiting acknowledgement; low-risk verification queue | Acknowledgement time; verified today; returned | Beat, category | 5 min online |
| SI (ward) | Priority inbox; verification queue; GVP checks due by 09:00; returns and appeals | Within-deadline %; median hours to verify; reopen rate; GVP checks done | Beat, category, source, priority | 5 min |
| CSI (cluster) | Ward comparison; audit sample to do; escalations | Within-deadline % by ward; audit pass rate; appeals pending | Ward, date | 15 min |
| DHO (zone) | Zone map; GVP recurrence; integrity flags; contractor deficiencies; export | Within-deadline %; verified share; recurrence within 30 days; flags per 100 closures | Ward, cluster, category, date | Hourly; weekly snapshot |
| HQ (MoH SWM, CM&A Cell) | City by zone; weekly review-pack tables; link to Analytics v2.1 | Zone within-deadline %; verified-closure share; recurrence; audit pass | Zone, category, date | Daily; weekly freeze |
| ICCC operator | Live alert queue; alert-to-task and task-to-action times | Alerts acted on %; median alert-to-action | Camera, zone | Real time |
| Contractor supervisor | Own route-miss tasks; deficiency records; responses due | Deficiencies open; response time | D2D zone, vehicle | 15 min |
| Corporator | Election-ward summary; blurred before and after gallery; "request update" | Open, closed, overdue; GVPs active | Election ward, date | Daily |

---

## 5 Information architecture: two surfaces, four field tabs, nothing deeper than two taps

Two surfaces share one back end (D). The **field app** serves SSIs and Mukadams (optional welfare mode for kamdars). The **supervisor web** serves SIs, CSIs, DHOs, HQ, the ICCC, contractors and corporators. The field app has four bottom tabs and at most two levels, because menu depth hurt low-literacy users even in text-free interfaces ([Microsoft Research, CHI 2013](https://www.microsoft.com/en-us/research/?p=287)) (S).

```mermaid
flowchart LR
  ROOT["Safai Setu"] --> FA["Field app: Android, Gujarati first"]
  ROOT --> WB["Supervisor web: desktop and tablet"]
  FA --> F1["F1 Sign in and language"]
  FA --> F2["F2 આજનું કામ: Today's work"]
  F2 --> F3["F3 Task detail"]
  F3 --> F4["F4 Evidence camera"]
  F3 --> F7["F7 Returned task and appeal"]
  FA --> F5["F5 કચરાની જાણ કરો: Report a spot"]
  F5 --> F4
  FA --> F6["F6 મોકલવાનું બાકી: Outbox"]
  FA --> F8["F8 મદદ: Help and data notice"]
  WB --> W1["W1 Inbox and triage"]
  W1 --> W2["W2 Assign"]
  W1 --> W4["W4 Duplicate review"]
  WB --> W3["W3 Verification queue"]
  W3 --> W7["W7 Task history"]
  WB --> W5["W5 Hotspot register"]
  WB --> W6["W6 Roster and beats"]
  WB --> W8["W8 Dashboards and reports"]
  W8 --> W9["W9 Corporator ward view, Phase 2"]
  WB --> WA["WA Admin: categories, deadlines, reason codes, users"]
```

---

## 5b Screen-by-screen requirements for the MVP

Every row is a design proposal (D). Thresholds marked (A) are assumptions to tune in the pilot.

| Screen | Purpose and user | Key fields | Actions | Validations | Empty and error states |
|---|---|---|---|---|---|
| **F1 Sign in** | Start a shift; SSI, Mukadam | Employee number (same as CMS back office, as Analytics v2.1 uses, V); OTP; language (default ગુજરાતી) | Sign in; switch language | Number must exist in roster; one active device per user | "Not in roster: contact your SI"; offline sign-in allowed for 7 days after last online sign-in (A) |
| **F2 Today's work** | See what needs attention first; Mukadam, SSI | Card: photo thumbnail, category icon and label, landmark, distance, time-left chip, source badge (CMS, Swachhata, staff, CCTV), status | Open; accept; call SSI | Sorted by the priority rule (Appendix) | Empty: "No pending work" plus "Report a spot". Offline: "Saved list from 07:42; no network" |
| **F3 Task detail** | Act on one task | Source photos; map pin with accuracy circle; description (Gujarati); deadline; last three history events | Accept; Cannot do (reason list); Navigate; Start (before photo); Complete (after photo) | Decline needs a reason code; Start more than 100 m from the pin warns but does not block | Missing pin: "Find the spot" with draggable pin, keeping the raw fix |
| **F4 Evidence camera** | Capture proof that cannot be faked easily | Live camera; ghost overlay of the before photo for the after shot; GPS accuracy badge; hint "frame the garbage, avoid faces" | Capture; retake; use | No gallery. Accuracy over 30 m: retake or confirm pin (A). After photo over 50 m from before: reason required. Identical hash to any earlier photo: blocked | Camera permission denied: explain why and how to allow. Low storage: sync first |
| **F5 Report a spot** | Staff-originated report; SSI, Mukadam, SI | Photo (required); auto pin and landmark; category icons (heap, sweeping, dead animal, bin overflow, debris, burning); size (small, medium, large); optional 30 s voice remark | Submit (queued) | Photo and category required. Open task of the same category within 50 m: "Add to existing?" | Offline: saved to outbox with a clear badge |
| **F6 Outbox** | Trust that work was sent | Items with state: waiting, sending, sent, rejected by server (with reason) | Retry; view | Items captured over 24 h ago are flagged "late sync" for review, never auto-rejected (A) | Storage cap reached: block new photos until sync |
| **F7 Returned task and appeal** | Fix or contest a rejection; Mukadam, SSI | Verifier's reason code and note; marked-up photo; redo deadline | Redo; Appeal (reason plus optional voice note); Accept | Appeal within 3 working days; one appeal per return (A) | — |
| **F8 Help and data notice** | Explain data use; give support | Gujarati notice: what is collected, when, who sees it, how long; helpline; tutorial videos | Call helpline; replay tutorial | — | Works offline (cached) |
| **W1 Inbox and triage** | Decide what each item is; SI | ID; source; category; location; age; deadline; duplicate flag; AI suggestion labelled "AI સૂચન" | Triage; assign; file (reason and photo); transfer (reason); merge | File needs a reason code and evidence; transfer needs target and reason; priority edits logged | Empty: "No new items". CMS number not found: "Check number or add as staff report" |
| **W2 Assign** | Hand the job to a beat; SI, SSI | Suggested beat from pin and roster; Mukadam on duty; Mukadam's open load; Gujarati instruction (AI draft optional) | Assign; change beat; request vehicle or JCB | Beat must have an active owner; vacancy or leave falls back to the SSI | Roster gap: "Beat has no owner: update roster" |
| **W3 Verification queue** | Approve or return with evidence; SSI (low risk), SI | Before and after side by side; distance between pins; minutes between photos; accuracy; hash result; AI hint ("garbage still visible?", with confidence); risk reasons; worker's remark | **Approve (મંજૂર)**; **Return (પરત)** with reason; site visit; mark for audit | Verifier ≠ executor. Return needs a reason code. Hash-reuse flag blocks approval unless overridden with a written reason | Empty: "Nothing to verify". Photos still syncing: "Waiting for upload" |
| **W4 Duplicate review** | Merge or separate candidates; SI | Pairs with distance, time, photos, sources | Merge (choose primary); not a duplicate | Merge keeps the strictest deadline and all source IDs; cross-category merge needs a reason; undo within 24 h | Empty: "No candidates" |
| **W5 Hotspot register** | Run GVPs as long-lived assets; SI, DHO | GVP ID; landmark; pin; owner; check frequency; camera link; root cause; interventions; clean-day streak; recurrence count; status | Add; assign owner; log intervention; mark transformed; reopen | "Transformed" needs 30 consecutive clean days and four verified weekly checks (A) | Empty: "Import from CCTV hotspot list" |
| **W6 Roster and beats** | Keep routing true; SI proposes, CSI or DHO approves | Beat code; name; ward; SSI; Mukadam; effective from and to; optional polygon | Propose; approve; export in CMS assignee format | Every beat has one owner; no overlapping dates; every change versioned | Conflict: show both versions side by side |
| **W7 Task history** | One defensible record; all roles in scope | Event; actor and role; server time; device time; location at evidence moments only; AI artefacts with model and version; reasons | Export PDF for appeal or RTI | Read-only; append-only | — |
| **W8 Dashboards** | Monitor and review; SI, CSI, DHO | Widgets per §4b | Filter; drill down; export CSV | Exports logged | "No data for this range" |

---

## 5c User journeys: where today's phone calls become tomorrow's records

Emotions and pains are assumed from the evidence cited (A). Opportunities are design proposals (D).

### J1 Rakesh (SI) handles a CMS garbage-heap complaint

| Step | Action | Touchpoint | Emotion and pain | Opportunity |
|---|---|---|---|---|
| 1 | Receives complaint | Employee Connect (S) | Unsure: address vague; phone and WhatsApp complaints often lack a pin (V) | Import by number; ask Mukadam to pin the spot |
| 2 | Phones the SSI or Mukadam | Personal phone | Irritated: call unanswered; no record | Hand-down with acknowledgement timer |
| 3 | Gets a WhatsApp photo | WhatsApp (A) | Doubtful: cannot tell where or when it was taken | In-app geotagged before and after |
| 4 | Marks compliance | Employee Connect | Uneasy: certifying work he did not see (V) | Verification queue; compliance only after approval |
| 5 | Citizen reopens | CMS L2 (V) | Embarrassed in zone review | Reopen returns with full history and a cause field |

### J2 Nilesh (SSI) spots a heap on his morning walk

| Step | Action | Touchpoint | Emotion and pain | Opportunity |
|---|---|---|---|---|
| 1 | Sees a heap behind a vegetable market at 08:10 | None | Motivated, but no staff channel exists (V) | Report a spot in three taps |
| 2 | Wants it logged and owned | Paper diary (A) | Frustrated: invisible until a citizen complains | Staff report pushed to CMS |
| 3 | Phones the Mukadam | Phone | No proof of the instruction | Task with deadline and acknowledgement |
| 4 | Lane has weak signal | — | Anxious about losing the photo (A) | Offline outbox with a clear "saved" badge |
| 5 | Walks back at 10:30 to check | On foot | Tired: double trip | Low-risk photo verification from anywhere |

### J3 Ramilaben (Mukadam) meets a job she cannot do, then a rejection

| Step | Action | Touchpoint | Emotion and pain | Opportunity |
|---|---|---|---|---|
| 1 | Called to a "heap" | Phone | No photo, no exact spot | Task card with photo, pin and distance |
| 2 | Finds construction debris on a private plot | On site | Stuck: needs a JCB and an enforcement notice | "Cannot do" reasons re-route to C&D or enforcement |
| 3 | Next job done; SI says it is not clean | Phone | Feels blamed; no evidence either way | Return with reason code and marked-up photo |
| 4 | Disagrees | Argument | Powerless | Appeal to a second reviewer; status visible |
| 5 | Gang's work goes unrecorded | — | Unvalued | Gang-level credit for verified closures |

### J4 Dr Meena (DHO) prepares the weekly review

| Step | Action | Touchpoint | Emotion and pain | Opportunity |
|---|---|---|---|---|
| 1 | Pulls zone pendency | Analytics v2.1 (V) | Confident on citizen data | Keep using it; add a link |
| 2 | Asks SIs for hotspot status | Phone, WhatsApp | Tedious; answers inconsistent | GVP register with daily checks |
| 3 | Sees 250 m recurring squares (V) | Analytics map | Knows where, not why | Root cause and intervention log |
| 4 | Commissioner asks why one ward reopens | Review meeting (V) | Exposed: no evidence | Verified-closure share, audit pass rate |
| 5 | Corporator phones about a dump | Phone | Defensive | Read-only ward view with blurred photos |

---

## 5d Field mobile, offline, accessibility and Gujarati: concrete specs

| Area | Spec | Basis and label |
|---|---|---|
| Touch targets | Minimum 48 × 48 dp, 8 dp apart; primary field actions (camera, accept, complete) 56–64 dp | Android guidance ([Google](https://support.google.com/accessibility/android/answer/7101858)) (S); larger primary size is D |
| Navigation | Four bottom tabs; at most two levels; no hamburger menu | Depth hurts low-literacy users (S, CHI 2013); D |
| Icons | Semi-abstract pictograms always paired with a short Gujarati label; never icon-only | Text-free studies ([Medhi, ToCHI](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)) (S); D |
| Typeface | Noto Sans Gujarati UI for Gujarati, Noto Sans for Latin | Built for tight UI line space ([Noto](https://notofonts.github.io/noto-docs/specimen/NotoSansGujaratiUI)) (S) |
| Type size | Body ≥ 16 sp; labels ≥ 14 sp; key numbers 20 sp; scale with system font size up to 200% | GIGW: platform settings must work in-app ([GIGW](https://guidelines.india.gov.in/accessibility-guidelines-and-attributes/)) (S); D |
| Line height | 1.5–1.8 for Gujarati; test on devices | UX4G uses 1.8 for Devanagari ([UX4G](https://www.ux4g.gov.in/foundations/typography)) (S); D |
| Contrast | ≥ 4.5:1 text, ≥ 3:1 icons; "sunlight" high-contrast theme | WCAG 2.1 AA via GIGW 3.0 (S); D |
| Status | Colour plus icon plus word, never colour alone | WCAG 1.4.1 (S); D |
| Numbers | Western digits for IDs and times (matches the CMS); Gujarati numerals as an option | D |
| Voice | Optional; 30 s cap; transcript shown for edit; audio kept for the supervisor; earphone playback | Sarvam REST limit 30 s ([docs](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe.md)) (V); 26.7% of ASHA messages were voice, 59% taps ([ASHABot](https://arxiv.org/html/2409.10913v3)) (V) |
| Offline model | Local database is the source of truth; every report, status change and photo is a lazy write, queued and retried with backoff | [Android offline-first](https://developer.android.com/topic/architecture/data-layer/offline-first) (V) |
| Conflicts | Server decides status (an offline "done" cannot overwrite a later "reassigned"; it is flagged); last write wins for remarks | Android guidance (V); D |
| Photo pipeline | Long edge 1,280–1,600 px; JPEG quality 70–80; hash at capture; store device time, time since boot, GPS with accuracy, mock flag, task ID | A (no source tested these values) |
| Storage | Outbox cap 200 MB; warn at 80% | A |
| Device floor | Android 8+, 2–3 GB RAM, GPS required | A; one budget tablet lacks GPS ([Smartprix](https://www.smartprix.com/tablets/samsung-galaxy-tab-a11-4gb-64gb-lte-ppd16iyt6v02)) (S) |
| Build | MVP as a PWA; production as native Android (camera control, background sync) | D |
| Maps | MapLibre with a self-hosted Surat-only vector tile file; never the public OSM tile server offline; geocode through a cache at ≤ 1 request a second or a self-hosted instance | OSM tile and Nominatim policies ([tiles](https://operations.osmfoundation.org/policies/tiles/); [Nominatim](https://operations.osmfoundation.org/policies/nominatim/)) (V) |
| Location display | Accuracy circle; pin draggable within 50 m; raw and adjusted pins both kept; show SMC ward and beat name plus landmark, not street names | D |
| Accessibility law | Conform to IS 17802, mandatory for government ICT since May 2023; vendor Accessibility Conformance Report | [SCC Online](https://www.scconline.com/blog/post/2023/05/12/ministry-of-social-justice-and-empowerment-notified-rights-of-persons-with-disabilities-amendment-rules-2023-legal-news/) (V); draft 2026 rules ([IndiaLaw](https://www.indialaw.in/blog/regulatory/rpwd-amendment-rules-2026/)) (V) |
| Screen reader | Gujarati TalkBack labels on every control | D |
| No smartphone | Mukadam records for the gang; nobody is excluded for lack of a device | AP objection (S); D |
| Training | Two hours in person per ward, a peer "buddy", phone helpline | Training and troubleshooting gaps among frontline health workers ([New Lines](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)) (S); D |

### Gujarati UI glossary (validate with a native-speaking SI before build, A)

| English | Gujarati | Note |
|---|---|---|
| Today's work | આજનું કામ | Home tab |
| My tasks | મારાં કામ | |
| Report garbage | કચરાની જાણ કરો | Report tab |
| Garbage heap | કચરાનો ઢગલો | Charter: કચરાના ઢગલાનો નિકાલ (V) |
| Sweeping not done | સફાઈ થઈ નથી | Charter: સફાઈ કામ ન થાય (V) |
| Dead animal | મૃત પ્રાણી | |
| Debris | કાટમાળ | |
| Complaint / complaint number | ફરિયાદ / ફરિયાદ નંબર | |
| Beat | બીટ | Transliteration (A) |
| Ward / zone | વોર્ડ / ઝોન | |
| Sanitary Inspector | આરોગ્ય નિરીક્ષક | RTI (V) |
| Sub-Inspector | મદદનીશ આરોગ્ય નિરીક્ષક | RTI (V) |
| Chief Sanitary Inspector | મુખ્ય આરોગ્ય નિરીક્ષક | RTI (V) |
| Deputy Health Officer | નાયબ આરોગ્ય અધિકારી | RTI (V) |
| Mukadam | મુકાદમ | RTI (V) |
| Sanitation worker | સફાઈ કામદાર | |
| Before photo / after photo | પહેલાંનો ફોટો / પછીનો ફોટો | |
| Take photo / retake | ફોટો લો / ફરી ફોટો લો | |
| Location | સ્થળ | |
| Assign | સોંપો | |
| Accept | સ્વીકારો | |
| Cannot do | થઈ શકે તેમ નથી | Opens reason list |
| Completed | પૂર્ણ | |
| Pending | બાકી | |
| Time left | બાકી સમય | |
| Overdue | સમય મર્યાદા વીતી ગઈ | |
| Urgent | તાત્કાલિક | P1 badge |
| Verify | ખરાઈ કરો | |
| Approve | મંજૂર કરો | |
| Return | પરત મોકલો | |
| Reason (required) | કારણ (ફરજિયાત) | |
| Escalate | ઉપરી અધિકારીને મોકલો | |
| Duplicate / merge | એક જ ફરિયાદ / જોડો | |
| Hotspot | વારંવાર કચરો થતું સ્થળ | Descriptive (A) |
| Waiting to send / sent | મોકલવાનું બાકી / મોકલાઈ ગયું | Outbox |
| No network | નેટવર્ક નથી | |
| Appeal | અપીલ | |
| History | ઇતિહાસ | |
| AI suggestion | AI સૂચન | Always "suggestion" |
| Speak to write | બોલીને લખો | Voice button |
| Shift start / end | ફરજ શરૂ / ફરજ પૂરી | |
| Help | મદદ | |

---

## 6 Benchmarks: cities that fixed closure quality added a second person, not a better camera

| Platform | Users | Staff features | How closure is verified | Results | Lesson for SMC | Label |
|---|---|---|---|---|---|---|
| Swachhata-MoHUA + SBM-Engineer (national) | Citizens; ULB field officials | Assignment, map location, after photo; geo-validation added Oct 2025; photo timestamp later | Official's photo; citizen rating and reopen | 2.39 crore complaints, 2.24 crore resolved, "above 93.72%", self-reported ([SBM-U](https://sbmurban.org/digital-innovations); [App Store](https://apps.apple.com/gm/app/sbm-engineer/id1602100694)) | Even the national app added location checks only in 2025; treat the after photo as a claim | V |
| Ahmedabad AMC CCRS 2.0 (same state) | Citizens; officials | Before and after photos with AI checks; grouping of similar complaints; ward and zone dashboard; ETA to citizen | AI photo check; photo check before a reopen is accepted | About ₹1 crore, 2–3 months, 190+ complaint types; launch status unknown ([Gujarat Samachar](https://english.gujaratsamachar.com/news/gujarat/ai-powered-ccrs-2-0-ahmedabad-civic-body-to-monitor-complaint-redressal-curb-premature-closures-38442642280.html)) | Surat's nearest peer is already moving to before and after plus dedupe; match it | V |
| GHMC Hyderabad | Named staff; Swachha Sathis; tipper owners | 2,451 GVPs handed to 935 staff; status upload 08:30–09:00; clean by 9 am; fallback vehicle charged to defaulter | A monitor covers about 10 GVPs | No outcomes published ([Telangana Today](https://telanganatoday.com/ghmc-adopts-new-approach-to-eliminate-garbage-vulnerable-points)) | Named owner and daily deadline transfer directly to SMC wards | V |
| GHMC, earlier | — | Claimed all 1,116 GVPs eliminated in 2016 | Rangoli at cleared spots | Dumping back within months ([Hans India](https://www.thehansindia.com/posts/index/Telangana/2016-10-14/Tall-claims-dumped/258592)) | "Eliminated" needs a sustained-clean test | S |
| Indore 311 | Citizens; IMC staff | Live D2D vehicle dashboard; "Know Your Safai Mitra" shows the assigned worker as on duty, on leave or absent; residents rate workers | Not published | Rules behind ratings unpublished ([Elets](https://egov.eletsonline.com/?p=107399)) | Public view of named workers raises fairness questions; SMC should not copy it before publishing rules | V |
| BBMP Sahaaya 2.0 | Citizens; ward staff; call centre | Complaint queue; "double escalation" | Call-centre confirmation with the complainant | 6 of 11,785 resolved in a 2020 period ([Logical Indian](https://thelogicalindian.com/news/bbmp-sahaaya-app)) | Citizen callback helps but does not replace field checks | S |
| Delhi MCD-311 | Citizens; staff | Photo closure | Worker's own photo | Opposition claims fixes "by taking pictures" ([Millennium Post](https://www.millenniumpost.in/delhi/lop-raja-iqbal-singh-claims-mcd-app-failed-537701)) | Executor's photo is not verification | S / P |
| Gurugram MCG | Sanitary inspectors | Grievance and monitoring portals | Field inspection | AI-edited after photo; "Fly GPS" spoofing; two contract staff relieved of duty ([Business Today](https://www.businesstoday.in/technology/artificial-intelligence/story/think-ai-can-hide-the-truth-how-2-gurugram-municipal-workers-lost-their-jobs-over-digital-fraud-540865-2026-07-03)) | Random field audits catch what apps miss | V |
| Chennai GCC draft concession | Contractor; Independent Engineer; GCC | GPS routes; daily KPI report | Independent Engineer; hotspots physically verified daily; inspections "without any notice" | 50% of pay performance-based; 25% surcharge for repeat slabs; area removable after 90 days of breach ([TNIDB](https://tnidb.tn.gov.in/media/filer_public/cb/ea/cbea4c13-a9e0-4ed8-8ffb-cb6bc504fe01/vol_iia_dca_pkgii_21062019.pdf)) | Template for evidence-grade D2D oversight (draft; signed values unknown) | V |
| Mumbai BMC (Aug 2026) | Ward officials | Identify generators, plug collection gaps, geo-tag hotspots, CCTV at 73 spots | Not stated | 231 GVPs, 49 "permanently removed"; no before-after data ([Free Press Journal](https://www.freepressjournal.in/mumbai/mumbai-bmc-eliminates-49-garbage-vulnerable-points-installs-cctv-cameras-at-73-dumping-prone-locations)) | Fix the root cause first | V |
| Kerala Harithamithram | Haritha Karma Sena | QR code scanned at each household visit; live data to state servers | Scan as proof of visit | About 80% household adoption reported ([South First](https://thesouthfirst.com/kerala/how-digitalisation-will-help-kerala-soon-become-indias-first-zero-waste-state/)) | Tie proof to the place, not the worker's body | V |
| NYC 311 / DSNY | Citizens; 10,000+ staff | Category SLAs; dumping cameras; reward programme | Agency closure | Missed collection within 5 days: 98% (FY26); dirty conditions within 7 days: 96%; 339 cameras, 930 summonses, 653 vehicles impounded ([MMR FY2026](https://www.nyc.gov/assets/operations/downloads/pdf/mmr2026/dsny.pdf)) | Publish "% within deadline" per category | V |
| FixMyStreet Pro (UK) | Councils; inspectors | Role permissions; inspector shortlists; offline cache and sync; duplicate prompts; photo redaction; CSV dashboard | Council marks fixed | Reports with photos about 15% more likely to be fixed (associational) ([manual](https://fixmystreet.org/pro-manual/print/); [mySociety](https://www.mysociety.org/2020/11/16/do-photos-help-resolution-of-fixmystreet-reports/)) | Two layers: public request, staff work order | V |
| SeeClickFix + Cityworks (US) | Residents; crews | Work-order connector | Closing the work order closes the request | Vendor case studies only ([CivicPlus](https://www.civicplus.help/seeclickfix/docs/seeclickfix-connect-for-cityworks)) | One closure, two systems in sync | S |
| Singapore OneService | 10 agencies, 17 town councils | AI case routing | Close "only upon complete resolution" | 175 man-days a month saved by routing ([MSO factsheet](https://www.mnd.gov.sg/docs/default-source/mnd-documents/cos2019/mso_factsheet_smarter_services_for_residents_with_residents.pdf)) | AI fits routing better than judging | S |
| Seoul; Dobong District | Monitors; enforcement teams | 82 CCTVs with two live monitors and a night team (Dobong) | Crew registers outcome | City: 107 cameras over five years "without significant results" while reports rose from 10,702 to 18,259 ([Asia Economy](https://view.asiae.co.kr/en/article/2024102815205607979)); Dobong claims dumping ended at 10 sites ([Financial News](https://en.fnnews.com/news/202604161813585260)) | Cameras work only when people act on them | V |
| Dallas, Birmingham, Dubai AI cameras | Enforcement | Truck-mounted or CCTV detection | Human review | Dallas 3-year contract ~$2.56 million, blurs faces and plates ([Dallas](https://content.govdelivery.com/accounts/txdallas/bulletins/3ff46f2)); Birmingham tuned out false alerts and lost sensitivity ([eWeek](https://www.eweek.com/news/ai-cctv-illegal-dumping/)) | Start with human review; blur by default | S |
| Chandigarh HETS watches | ~4,000 sanitation workers | GPS, microphone, SIM, camera; ICCC watches "green dots" | Watch off = absent | ~US$278,000 a year; workers wrongly marked absent; avoided toilet breaks ([Undark](https://undark.org/2022/05/02/in-india-digital-snooping-on-sanitation-workers/)) | Failure: do not track bodies | V |
| MGNREGA NMMS | Rural workers; officials | Two geotagged photos a day | Initially none; now 100% manual | Seven misuse types; ministry reverted to manual verification in July 2025 ([Down To Earth](https://www.downtoearth.org.in/governance/rural-ministry-backtracks-on-digital-first-attendance-system-for-mgnregs-workers-after-misuse-and-manipulation-instances)) | Photo rules without verification get gamed | V |

### Best practices to adopt

| Practice | Evidence | Apply in Safai Setu (D) |
|---|---|---|
| Separate complaint, work order and verification | FixMyStreet Pro, SeeClickFix (V/S) | Three records; CMS closes only after verification |
| Named owner, daily deadline per hotspot | GHMC 2023 (V) | GVP owner; check by 09:00 |
| Independent, unannounced checks | Chennai (V); Gurugram caught by inspection (V) | Random audit sample per CSI |
| Fix collection gaps before policing | Mumbai (V); NYC basket routes and 56% fewer overflow complaints ([PMMR 2023](https://www.nyc.gov/assets/operations/downloads/pdf/pmmr2023/dsny.pdf)) (S) | Root-cause field on every recurrence |
| Category deadlines published as "% within" | NYC (V) | KPI 1 |
| Offline shortlists for inspectors | FixMyStreet Pro (V) | Field outbox and cached task list |
| Blur by default | Dallas (S); FixMyStreet redaction (V) | Blurred derivatives for wide views |

### Failures to design against

| Failure | Where | Design response (D) |
|---|---|---|
| Executor's photo closes the case | Delhi, Bengaluru (S); Surat review (S) | Verifier ≠ executor |
| Edited or reused photos | Gurugram (V); NMMS identical photos (V) | In-app camera; hash checks; audits |
| Spoofed GPS | Gurugram "Fly GPS" (V) | Mock flags plus field audit; GPS never sole proof |
| Face attendance beaten with photos | GHMC 2024 (V); Telangana 2025 (V) | No new face attendance |
| Hotspots "eliminated" then back | GHMC (S); Bengaluru (S) | 30-day clean test; recurrence counter |
| Surveillance of workers | Chandigarh (V) | Task, not person, tracking |
| Gaming of national rankings | Surat named in 2017 (V) | Integrity KPIs weigh as much as speed |

---

## 7 Business rules and edge cases: thirty-four rules that keep speed honest

All rules are design proposals (D). Numeric thresholds are assumptions (A) to tune in the pilot unless labelled.

| ID | Trigger | Rule | System behaviour |
|---|---|---|---|
| BR-01 | New item within 50 m, same category, open, within 72 h of another | Possible duplicate | Suggest merge to SI; never auto-merge (FixMyStreet, V) |
| BR-02 | SI merges items from CMS and Swachhata | Keep all source IDs; strictest deadline | Compliance pushed to every source on verification |
| BR-03 | Photo hash equals any stored photo | Reused photo | Block; near-match (≤ 8 bits on a 64-bit hash, A) flags for review |
| BR-04 | Merge was wrong | Undo allowed | SI or CSI can split within 24 h; both histories kept |
| BR-05 | Item is private property, another department or outside SMC | File or transfer | Only with reason code, photo and SI approval; filed items enter the audit sample (CMS filing, V) |
| BR-06 | Staff report shows no garbage | Possible false report | SI cancels with reason; reporter's cancellation rate visible to CSI |
| BR-07 | Wrong category | Re-categorise | Deadline still counts from first receipt, as CMS counts pendency from registration (V) |
| BR-08 | Pin outside the reporter's beat or ward | Boundary case | Suggest the correct beat; never block |
| BR-09 | Mukadam declines | Reason codes: not my beat; needs vehicle or JCB; private land; hazardous waste; large dead animal; construction debris; unsafe; already clean | Auto re-route by code: large dead animals to the central SWM contractor (V contract exists), debris to the C&D stream (V plant), private land to enforcement |
| BR-10 | Same task declined twice | Ownership dispute | SI assigns directly; no third decline |
| BR-11 | "Already clean" on arrival | Needs proof | Photo required; verifier confirms; source closed as "no action needed" |
| BR-12 | Submission arrives | Risk tier | Low: first attempt, all checks pass. Medium: reopened once, GVP, Swachhata-linked, any flag. High: reopened twice, hash or location flag, verifier outlier |
| BR-13 | Any verification or appeal | Separation of duty | Verifier ≠ executor; appeal reviewer ≠ original verifier |
| BR-14 | Weekly | Random audit | At least 5% of verified closures per ward a week and 20 per CSI a month (Telangana precedent, V), weighted to fast closers and high-reopen wards |
| BR-15 | Return | Reason required | Code plus note; second return forces an SI site visit |
| BR-16 | AI produces a hint | Advisory only | Labelled "AI સૂચન"; cannot approve, return, file or merge |
| BR-17 | Task created | Deadline | Minimum of CMS sub-category SLA, Swachhata SLA if linked, and P1/P2 default; counted from first receipt in any channel |
| BR-18 | Ladder step reached (§3b) | Escalate | Notify; never reassign automatically |
| BR-19 | Pending over a month | HQ visibility | Auto-listed in the weekly review statement (current practice, V) |
| BR-20 | Night or evening shift task | Shift-aware timers | Deadlines never pause; acknowledgement timers run only in rostered shifts |
| BR-21 | Festival surge (Diwali, Ganesh immersion) | Surge mode | DHO may widen internal targets with a logged reason; CMS deadlines unchanged (Diwali over 4,000 t, V) |
| BR-22 | Item synced over 24 h after capture | Late sync | Flag for review; never auto-reject (NMMS lesson, V) |
| BR-23 | Offline status change conflicts with server | Server wins | Device change stored as a flagged proposal (Android guidance, V) |
| BR-24 | GPS accuracy over 30 m or mock location detected | Weak location | Retake or confirm pin; mock flag goes to supervisor review |
| BR-25 | Photos still uploading | Incomplete evidence | Metadata syncs first; task cannot be verified until both photos arrive |
| BR-26 | Any location capture | Shift-bound | Location only at report, start, before photo, after photo, closure, and only in rostered shift; no background tracking |
| BR-27 | Any discipline or pay consequence | Human decision | Never automatic from app data; needs reason and appeal route |
| BR-28 | Photo viewed | Scope and log | Originals only within scope, every view logged; dashboards, exports and corporator view use blurred copies |
| BR-29 | Individual performance requested | Need to know | Self and direct supervisor only; higher levels see teams unless an audit case is open |
| BR-30 | Roster change | Approval | SI proposes, CSI or DHO approves; effective-dated; synced to CMS assignee master |
| BR-31 | Corporator presses "request update" | Note, not command | Note to SI with a 48 h reply target (A); corporator cannot change status (circular, V) |
| BR-32 | GVP clean streak | Transformation test | "Transformed" after 30 consecutive clean days and four verified weekly checks; recurrence within 90 days reopens it and adds to its count |
| BR-33 | ICCC CCTV alert | Act or explain | Task within 2 h in shift, or reasoned dismissal |
| BR-34 | D2D route-miss deficiency | Due process | Contractor has 24 h to respond with evidence before confirmation; penalty per contract (penalties exist, V) |

---

## 7b Security, privacy and accountability: track tasks, not people

### Worker-monitoring principles

| Principle (D) | Why (evidence) |
|---|---|
| Track tasks and places, not bodies: location only at evidence moments | Chandigarh watches with GPS, microphone and camera; workers traced to homes, avoided toilet breaks ([Undark](https://undark.org/2022/05/02/in-india-digital-snooping-on-sanitation-workers/)) (V) |
| Location only inside rostered shifts | Off-shift calls and home tracing in Chandigarh (V) |
| No new attendance system; read biometric muster later, read-only | SMC already runs biometric attendance ([NITI](https://frontiertech.niti.gov.in/story/cleaner-cities-healthier-lives-how-surats-iccc-is-advancing-urban-sanitation-and-public-health/); [tender](https://www.suratmunicipal.gov.in/Contents/News/15043.pdf)) (V); face attendance was gamed in GHMC ([Siasat](https://www.siasat.com/hyderabad-fake-attendance-scandal-uncovered-in-ghmc-3046613)) (V) and Telangana ([Telangana Today](https://telanganatoday.com/panchayat-secretaries-mark-attendance-with-cms-photos-shirtless-selfies-on-facial-recognition-app)) (V) |
| No automatic wage cuts | NMMS "one photo = half-day wage" ([Down To Earth](https://www.downtoearth.org.in/governance/rural-ministry-backtracks-on-digital-first-attendance-system-for-mgnregs-workers-after-misuse-and-manipulation-instances)) (V); driver marked inactive for a week while working (V, Undark) |
| Appeal for every rejection, with visible status | NMMS workers could not see whether photos were accepted ([The Wire](https://thewire.in/labour/two-photos-or-no-pay-how-the-nmms-app-has-reduced-mgnregs-to-a-farce)) (S) |
| Team metrics by default | Individual ratings in Indore have unpublished rules (V) |
| Plain Gujarati notice of what is collected | Chandigarh workers "were never told" (V) |
| Consult unions before rollout | Strikes in Chandigarh ([The Wire](https://thewire.in/labour/how-digital-snooping-on-sanitation-workers-is-worsening-their-struggles)) (S) and a strike threat in Bhopal ([Free Press Journal](https://www.freepressjournal.in/bhopal/bhopal-news-1000-bhopal-municipal-corporation-workers-threaten-strike-over-15-day-salary)) (S); Surat's union is already mobilised over contracting (V) |
| Give workers something: PPE requests, injury reports | 65% of sanitation workers surveyed in Gandhinagar, Surat and Ahmedabad lacked protective gear (V, Newslaundry) |

### Photo privacy

| Control (D) | Detail |
|---|---|
| Capture hint | "Frame the garbage, avoid faces" in the camera |
| Server-side blurring | Faces and plates blurred on all derivatives with an open detector such as EgoBlur ([docs](https://facebookresearch.github.io/projectaria_tools/docs/open_models/egoblur)) (S). Untested on Indian plates and crowded scenes: measure recall on a few hundred Surat photos; add a manual blur tool |
| Originals | Restricted to ward scope, audit and enforcement; every view logged |
| Enforcement exception | Unblurred plates visible to the enforcement role for vehicle tracing, which SMC already does (V) |
| Metadata | EXIF stripped from derivatives; GPS and time kept only in the database |
| Public and corporator views | Blurred only; aggregated to ward; never a worker's live location |

### Retention (proposal)

| Data | Keep (D) | Basis |
|---|---|---|
| Original photos and evidence locations | 1 year after closure, or until an appeal or enforcement case ends | DPDP Rule 8(3) minimum one year for personal data and processing logs ([Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)) (V) |
| Blurred thumbnails for hotspot history | 3 years | A |
| Audit and access logs | At least 1 year, in India | DPDP Rules 6 and 8(3) (V); CERT-In 180 days ([Directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf)) (V) |
| Voice remarks | Same as originals | A |

### Legal obligations in brief

| Law | Obligation | Design response (D) |
|---|---|---|
| DPDP Act 2023 and Rules 2025 | SMC is "State" (s.2(zb)); can process for "any function under any law" (s.7(c)) without consent; Second Schedule standards; accuracy duty where data drives a decision (s.8(3)); security safeguards (Rule 6); breach report to the Board within 72 h (Rule 7); one-year logs (Rule 8(3)); main duties from about 13 May 2027 ([Act](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf); [Inc42](https://inc42.com/buzz/dpdp-act-implementation-meity-opens-consent-manager-registration-portal/)) (V) | Build to the full Act now; worker can see and contest data used against them; DPO contact in the notice |
| CERT-In Directions 2022 | Report incidents within 6 hours; logs 180 days in India; NTP sync; named point of contact (V) | Logging, clock sync and an incident runbook from day one |
| CERT-In guidelines 2023 | Host in government data centres or MeitY-empanelled clouds; CERT-In-empanelled audit before go-live ([guidelines](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf)) (V; binding on central entities, de facto standard for SMC, A) | Host at GSDC or SMC's ICCC data centre; audit before pilot |
| Government AI-use signals | June 2026 restriction on "unapproved external AI platforms" for official data ([NewsX](https://www.newsx.com/business/using-unapproved-ai-tools-in-government-offices-heres-what-new-advisory-says-242809/)) (V, issuer unnamed) | India-hosted or self-hosted AI in production; prototype uses synthetic data only |
| RTI Act | AI outputs and logs are "records" ([RTI Act](https://cic.gov.in/sites/default/files/RTI-Act_English.pdf)) (V) | Store AI artefacts with model, version and time; officer reasons separate |
| RPwD Rules | IS 17802 conformance (V) | §5d |

### Accountability controls

| Control (D) | Effect |
|---|---|
| Append-only event log; no deletes | Every change attributable |
| Separation of duty (BR-13) | No self-certification |
| Overrides need a written reason and are sampled for audit | Discretion stays visible |
| AI artefacts labelled with model and version | RTI-ready; drift detectable |
| Role scope from roster, approved by CSI or DHO | Least privilege |

---

## 8 KPIs: speed counts only when integrity holds

Definitions are design proposals (D). Targets are assumptions (A) to reset after the Phase 0 baseline. Rates drive comparisons; raw counts never rank wards, because high-reporting areas are not necessarily dirtier ([mySociety](https://www.mysociety.org/2024/02/06/statement-from-mysociety-regarding-misuse-of-fixmystreet-data/)) (S); ([ThePrint](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/)) (V).

| # | KPI | Formula | Data source | Target (A) | Level |
|---|---|---|---|---|---|
| 1 | Within-deadline rate | Verified closures within deadline ÷ all closures, by category | Safai Setu | P1 ≥ 90%, P2 ≥ 95% by month 6 | Ward, zone, city |
| 2 | Resolution time | Median and 90th-percentile hours, receipt to verified closure, by category | Safai Setu | P1 median ≤ 12 h | Ward, zone |
| 3 | Pending by age | Open tasks in 0–2, 3–7, 8–15, 16+ day buckets (Analytics buckets, V) | Safai Setu | 16+ days = 0 | Ward, zone |
| 4 | Pending vs completed | Opened vs verified per week | Safai Setu | Completed ≥ opened | Ward |
| 5 | Acknowledgement time | Median minutes, assignment to Mukadam accept, in shift | Safai Setu | ≤ 30 min | Ward |
| 6 | Verification lead time | Median working hours, submission to verdict | Safai Setu | ≤ 4 h | Ward |
| 7 | Staff-originated share | Staff reports ÷ all tasks | Safai Setu | Track; rising is good, never ranked | Ward |
| 8 | Ward cleanliness index | Mean of KPI 1, (1 − KPI 10), (1 − KPI 11) and KPI 15 | Safai Setu | Rising trend | Ward, zone |
| 9 | Hotspots transformed | GVPs passing the 30-day test | GVP register | Trend up | Ward, zone |
| 10 | Reopen rate | Reopened ÷ verified closures (CMS definition, V) | CMS / Analytics | −30% vs baseline | Ward, zone |
| 11 | 30-day repeat at same spot | Closures followed by a same-category task within 100 m in 30 days ÷ closures (aligns with Analytics 100 m squares, V) | Safai Setu | −25% vs baseline | Ward, zone |
| 12 | GVP recurrence | Transformed GVPs recurring within 90 days ÷ transformed | GVP register | ≤ 20% | Zone, city |
| 13 | **Integrity**: evidence completeness | Closures with in-app before and after within 50 m ÷ closures | Safai Setu | ≥ 95% | Ward |
| 14 | **Integrity**: far-from-site | CMS rule: compliance GPS > 1 km from complaint (V) | Analytics | ≈ 0 for portal-routed | Ward |
| 15 | **Integrity**: audit pass rate | Audited closures confirmed clean ÷ audited | Audit module | ≥ 95% | Cluster, zone |
| 16 | **Integrity**: flags per 100 closures | Hash reuse, mock location, late sync, distance | Safai Setu | Investigate outliers; no target | Ward |
| 17 | **Integrity**: filed vs expected | Officer filing rate vs city rate per sub-category (Analytics method, V) | Analytics | Within expected band | Officer (supervisor view) |
| 18 | **Fairness**: appeal overturn rate | Appeals upheld ÷ appeals | Safai Setu | 10–30%; above 30% means verifiers need calibration | Ward |
| 19 | **Fairness**: actions on app data alone | Pay or discipline actions without a human-reasoned decision | HR records | 0 | City |
| 20 | Team productivity | Verified tasks per gang-shift, by category | Safai Setu | Trend; team level only | Ward |
| 21 | CCTV alert-to-action | Median minutes; share of alerts acted on | ICCC + Safai Setu | ≤ 120 min; ≥ 90% | Zone, city |
| 22 | Contractor deficiencies | Confirmed deficiencies per 1,000 trips; response time | Safai Setu + VTS | Trend down | D2D zone |
| 23 | Adoption | Weekly active supervisors ÷ rostered supervisors | Safai Setu | ≥ 80% by month 3 | Ward |

---

## Sample use cases: eight days in a Surat ward

All use cases are design proposals (D). Names are fictional. Times are illustrative (A).

### UC1 CMS garbage heap to verified closure (route R1)

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | Citizen | Registers "garbage heap" in the SMC app; CMS assigns it to the ward's L1 officer (V workflow) |
| 2 | SI | Imports the complaint number in W1. Deadline set to 24 h (charter default, V). No pin, so the task shows "find the spot" |
| 3 | SI | Assigns to beat B-07; Mukadam notified |
| 4 | Mukadam | Accepts at 07:20; on site drags the pin to the heap; before photo at 07:41 |
| 5 | Gang, Mukadam | Clears the heap; after photo at 08:25, 12 m from the before pin; all checks pass; AI hint "no garbage visible" |
| 6 | SSI | Low risk; approves at 09:10 |
| 7 | SI | Marks compliance in Employee Connect, pasting the task ID and the verified after photo; CMS closes and notifies the citizen (V). History shows four actors and three timestamps |

### UC2 Staff spot report with no signal

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | SSI | At 08:10 sees a heap behind a market; opens F5; no network |
| 2 | SSI | Takes photo, taps "heap" and "large"; item saved to the outbox with a "saved" badge |
| 3 | App | Checks cached open tasks within 50 m: none |
| 4 | App | Signal returns at 08:40; metadata syncs, then the photo; deadline counts from capture time, checked against time-since-boot |
| 5 | System | Routes to the beat's Mukadam; SI sees a "staff" badge; from Phase 2 it also posts to the CMS as a staff complaint |

### UC3 Same heap on Swachhata and the helpline

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | Citizens | One posts on Swachhata (12 h SLA, S); another calls the helpline and a clerk keys it into the CMS (V) |
| 2 | System | Both imported; 38 m apart, same category: BR-01 suggests a merge |
| 3 | SI | Merges; deadline becomes 12 h, the stricter clock |
| 4 | SSI | Verifies the closure |
| 5 | SI | Compliance recorded on both systems (by hand in the MVP); KPIs count one task with two sources |

### UC4 Mukadam declines: debris on a private plot

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | Mukadam | Arrives at a "heap"; finds construction debris on a private plot |
| 2 | Mukadam | "Cannot do" → "construction debris, private land" with a photo |
| 3 | System | BR-09 re-routes: C&D collection request and an SI enforcement task |
| 4 | SI | Issues a nuisance notice to the owner (SI penal-action duty, V) |
| 5 | SI | CMS compliance carries reason code "referred to C&D; notice issued", so the citizen sees why |

### UC5 Verification fails, worker appeals

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | System | After photo shows residue; AI hint "garbage may still be visible" (advisory) |
| 2 | SSI | Returns with "partly cleared" and a marked-up photo |
| 3 | Mukadam | Appeals by voice note: a shop dumped fresh waste after the gang left |
| 4 | SI (second reviewer) | Visits; upholds the appeal; closes the original task; opens a new task tagged "fresh dumping" and an enforcement task for the shop |
| 5 | System | Appeal outcome visible to the Mukadam; KPI 18 updated |

### UC6 A hotspot that keeps coming back

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | System | GVP-112 near a society gate recurs four times in 30 days; DHO dashboard flags it |
| 2 | SI | Logs root cause "D2D vehicle skips the lane" after two 07:30 photo checks |
| 3 | SI | Raises a contractor deficiency with photos and times |
| 4 | Contractor | Responds within 24 h (BR-34); route fixed |
| 5 | SI | Adds a bin and daily 09:00 check; after 30 clean days and four verified weekly checks, the GVP is "transformed" |

### UC7 CCTV catches a dumper

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | ICCC operator | At 21:40 sees a scooter rider dump a bag at a GVP camera; creates an alert task with a still |
| 2 | System | Morning cleanup task to the Mukadam (due by 09:00); enforcement task to the SI with the unblurred plate, visible to the enforcement role only |
| 3 | SI | Traces the owner; home visit and ₹100 fine (current practice, V) |
| 4 | System | Repeat-offender lookup on a later case shows a second offence: ₹500 (V) |
| 5 | System | KPI 21 records alert-to-action time |

### UC8 Corporator asks for an update

| Step | Actor | Action and system behaviour |
|---|---|---|
| 1 | Corporator | Residents complain about a dump |
| 2 | Corporator | Opens the ward view: task open, 6 h left, blurred photo |
| 3 | Corporator | Presses "request update"; a note reaches the SI |
| 4 | SI | Replies within 48 h (A), meeting the 30 Nov 2026 circular to inform corporators (V) |
| 5 | Corporator | Sees blurred before and after once verified; cannot change any status |

---

## 9 Roadmap: integrity first, integration second, intelligence last

```mermaid
flowchart LR
  P0["Phase 0, weeks 0-6: discovery and baseline"] --> G0{"Gate 0"}
  G0 -->|"Baseline exported, union briefed, ward chosen"| M["MVP pilot, months 2-4: one health ward"]
  M --> G1{"Gate 1"}
  G1 -->|"Evidence complete 95%, adoption 80%, reopen not worse"| P2["Phase 2, months 5-10: whole pilot zone"]
  P2 --> G2{"Gate 2"}
  G2 -->|"Reopen down 30%, repeat down 25%, audit pass 95%, CMS link live"| P3["Phase 3, months 11-18: all nine zones"]
  P3 --> L["Later: camera analytics, contract KPIs, other Gujarat cities"]
```

| Phase | Scope (D) | Gate to proceed (A) |
|---|---|---|
| **0 Discovery** (weeks 0–6) | Export 12 months of sanitation complaints from Analytics v2.1; CMS sub-category SLAs; assignee master; beat lists; five interviews per role; union briefing; DPIA-style risk note; choose the pilot ward | Baseline for KPIs 1–3, 10, 11, 14, 17; union and DHO sign-off |
| **MVP** (months 2–4) | One health ward: F1–F8, W1–W8; route R1 manual CMS link; staff reports; GVP register (basic); in-app camera and server checks; verification and appeals; PWA; no AI in production decisions | Evidence completeness ≥ 95%; adoption ≥ 80%; reopen rate no worse than baseline; zero pay actions on app data |
| **Phase 2** (months 5–10) | Whole zone; native Android; batch or API link to the CMS (R2/R3); Swachhata import; ICCC alerts; roster sync; random audits; corporator view; blurring; Gujarati voice remarks; AI hints after a Surat-labelled test set | Reopen down 30%; 30-day repeat down 25%; audit pass ≥ 95%; appeal overturn 10–30% |
| **Phase 3** (months 11–18) | All nine zones in randomised waves; D2D route-miss feed; contractor deficiency and KPI reports; read-only muster import; weekly review-pack export | City KPIs stable two quarters; ISD owns operations |

**Why this order.**
1. **Integrity before speed.** Verification and appeals ship in the MVP because self-certified closure is the documented gap (V). A faster loop without them would only speed up false closures.
2. **Reuse before rebuild.** Route R1 needs nothing from ISD's roughly 10 technical officers (V), so the pilot cannot stall on integration.
3. **Smallest user base first.** About 440 supervisory users (E) carry the loop; sweepers are optional users, which avoids device and surveillance problems.
4. **Hotspots early.** 300+ GVPs are already identified (V), and Swachh Survekshan 2025-26 scores "Garbage Points Transformation" ([toolkit](https://sbmurban.org/storage/app/media/pdf/SS-2025-26-Toolkit.pdf)) (S).
5. **AI last, and only as advice.** No published model has been tested on Surat images.

### AI, automation and GIS: what the evidence supports

| Capability | Use (D) | Accuracy evidence | Honest note | Phase |
|---|---|---|---|---|
| Garbage present or severity, from a photo | Hint at capture ("no garbage visible, retake?"), severity grade, after-photo flag | TACO baseline 15.9–26.2 AP, weak on small objects and new backgrounds ([TACO](https://ar5iv.labs.arxiv.org/html/2003.06975)) (V). Indian GVP model: YOLO11m mAP@50 0.91 on Telangana data ([arXiv 2511.07325](https://arxiv.org/abs/2511.07325)) (V; dataset size unknown) | Accuracy on Surat photos unknown. Label pilot photos (thousands arrive free) and test before use. Ultralytics YOLO is AGPL-3.0 unless licensed ([Ultralytics](https://www.ultralytics.com/license)) (S) | P2 |
| Before vs after comparison | Similarity score for the verifier | No published method or accuracy found (gap) | Hint only, never a verdict | P2 |
| Near-duplicate photos | Catch reused or lightly edited images | Perceptual hashing handles crops and compression; thresholds vary by study ([arXiv 1704.02602](https://arxiv.org/pdf/1704.02602)) (S) | Exact hash in MVP; perceptual in P2 | MVP, P2 |
| Gujarati speech-to-text | Remarks and appeals | Best systems ~19% WER, mean of five datasets ([SraVaani](https://arxiv.org/abs/2608.08235)) (V); IndicWhisper 17.8–33.2% by dataset ([Vistaar](https://github.com/AI4Bharat/vistaar)) (V) | One word in five may be wrong: always show the transcript; never for names or numbers | P2 |
| Gujarati drafting by an LLM | Task instructions, return reasons, weekly summaries | GPT-4o scored 74.6% in Gujarati vs 81.8% in English on MILU, 2024-era models ([MILU](https://arxiv.org/html/2411.02538v3)) (V) | Staff edit every draft; schemas and instructions in English, output in Gujarati | MVP (prototype), P2 |
| Face and plate blurring | Derivatives for wide views | EgoBlur detectors ([docs](https://facebookresearch.github.io/projectaria_tools/docs/open_models/egoblur)) (S); >90% recall on benchmarks ([arXiv 2308.13093](https://arxiv.org/pdf/2308.13093v2.pdf)) (S) | Untested on Indian plates and crowds; manual blur fallback | P2 |
| Hotspot prediction | Rank GVPs for checks | No Indian ML study predicting hotspots from complaints was found (gap). Analytics already maps 250 m squares recurring in 3 of 6 years (V) | Start descriptive; ML only with a year of clean data | P3 |
| CCTV dumping detection | Alerts into the task queue | Seoul cameras alone failed (V); Birmingham traded sensitivity for fewer false alerts (S) | Human review of every alert; measure alert-to-action | P3 |
| Routing and beat optimisation | Balance beats | ICCC claims route optimisation, self-reported ([NITI](https://frontiertech.niti.gov.in/story/cleaner-cities-healthier-lives-how-surats-iccc-is-advancing-urban-sanitation-and-public-health/)) (V) | Not needed for the pilot | P3 |
| GIS layers | Ward and beat lookup, maps | Sanitation ward KMZ exists in Analytics (V); beat polygons unknown; OSM tile and Nominatim limits (V) | Request layers from the SMC GIS Cell; digitise beats with SIs if absent | P2 |

### Cost envelope (E)

| Item | Method | Monthly cost |
|---|---|---|
| Gujarati speech-to-text | 440 users × 5 min × 22 days × ₹0.49/min ([Sarvam](https://www.sarvam.ai/api-pricing)) (V price) | ≈ ₹23,700 |
| LLM drafting | 10,000 tasks (A) × (2,000 input + 500 output tokens) at Claude Haiku 5.5's $0.10 / $0.50 per million ([pricing, checked 22 Dec 2026](https://platform.claude.com/docs/en/about-claude/pricing)) (V price) × ₹92.5/$ (A) | ≈ ₹420 |
| Self-hosted alternative | One IndiaAI L4 GPU, 8 h × 22 days × ₹44.86/h ([Ready Reckoner](https://compute.indiaai.gov.in/files/Ready-Reckoner.pdf)) (V price) | ≈ ₹7,900 |

AI running cost is trivial next to people, devices and integration. Budget decisions should turn on training, helpdesk and ISD time, not on tokens.

---

## Appendix: Kenpath fit and one-day build scope

### How Safai Setu meets the brief

| Brief requirement | How the prototype meets it (D) | Screen |
|---|---|---|
| 1 See pending items and what needs attention first | Priority inbox sorted by a plain-code rule with reason chips such as "૩ કલાક બાકી · ફરી ખોલાયેલ" (3 h left · reopened) | W1 (SI), F2 (Mukadam) |
| 2 Move each item through at least three steps | **Step 1 ચકાસણી (Triage)** → **Step 2 સોંપણી અને સફાઈ (Hand-down and cleanup evidence)** → **Step 3 ખરાઈ (Verification)** → closed and logged | W1, W2/F3–F4, W3 |
| 3 AI help where it genuinely helps | Step 1: explains duplicate candidates; suggests category and severity from photo and Gujarati text. Step 2: drafts the Gujarati instruction; transcribes a voice remark. Step 3: flags "garbage may still be visible"; summarises the evidence checks; drafts the Gujarati return reason. No AI in the priority rule or history, on purpose | W1, W2, W3 |
| 4 Human approves, rejects or returns | SI chooses **મંજૂર (Approve)**, **પરત (Return)** or **ફાઇલ (File, with reason)**; AI output is labelled "AI સૂચન" and the app works with AI switched off | W3, W1 |
| 5 Clear history | Append-only timeline: who, role, when, action, reason, AI artefact and model | W7 |

**Priority rule (D):** overdue first; then least time left against the strictest deadline; then P1 categories (heap, dead animal); then reopened items (L2 before L1); then GVP-linked; then oldest first.

### One-day build (about 8 hours)

| Block | Hours | Deliverable |
|---|---|---|
| Scaffold, data model, seed | 1.5 | Tables `task`, `event`, `photo`, `user(role)`, `beat`, `gvp`; 14 seed tasks; seed images |
| Inbox and priority rule | 1.5 | W1 list with filters and reason chips; Gujarati locale file; English toggle |
| Three step screens | 2.5 | Triage; hand-down with a mobile layout for the Mukadam (photo upload simulated from seed images with seeded GPS and time); verification side by side with Approve, Return, File |
| AI helpers | 1.5 | One `ai` module with `mock` mode (deterministic, from seed metadata) and `live` mode (one LLM call for Gujarati drafts and evidence summaries); every output labelled "AI સૂચન" |
| History and README | 1.0 | W7 timeline; README mapped below |

**Stack (D).** One Next.js app (pages and API routes), SQLite, JSON locale files with Gujarati as default, Noto Sans Gujarati. Mock AI by default so it runs offline; live AI behind an environment variable. **Out of scope:** real CMS import (mocked by complaint number), real camera and geofence (simulated from seeded metadata), offline sync (documented in the README), sign-in beyond a role switcher, maps beyond a distance readout.

### Seed data (synthetic; invented names, real zone names)

| # | Scenario | Tests |
|---|---|---|
| 1 | CMS garbage heap, 3 h left | Priority ordering |
| 2 | CMS heap, overdue by 5 h | Overdue on top; escalation chip |
| 3 | Sweeping not done, 40 h left | P2 handling |
| 4 | Swachhata heap 38 m from #1 | Duplicate suggestion; 12 h deadline wins |
| 5 | Staff spot report captured offline 26 h before sync | Late-sync flag |
| 6 | After photo 1.4 km from the before pin | Distance flag; Return |
| 7 | After photo identical to an earlier task's photo | Hash-reuse block |
| 8 | Mukadam declined: needs JCB | Re-route |
| 9 | Dead large animal | Transfer to central SWM contractor |
| 10 | Private plot debris | File with reason and photo |
| 11 | GVP recurring 4 times in 30 days | GVP flag; root cause |
| 12 | CCTV alert with plate | Enforcement task; restricted photo |
| 13 | Returned task under appeal | Second reviewer |
| 14 | Reopened once by citizen (L2) | Medium risk; history continuity |

### README items mapped to this report

| README item | What to write (D) | Source section |
|---|---|---|
| Problem and who it affects | SMC's CMS ends at the L1 officer; closure is self-certified; staff cannot report; hotspots recur. Affects SIs, SSIs, Mukadams, sweepers, citizens | Executive summary; §1b |
| What the app does and the workflow steps | Gujarati-first task, evidence and verification layer under the CMS; Triage → Hand-down and cleanup → Verification → History | §3, §3b, Appendix |
| Where AI helps and why | Triage hints, Gujarati drafts, after-photo flags and transcripts, because these are reading and writing tasks; never the decision, because accuracy on Surat images is unknown and pay or discipline may follow | §9 AI table; BR-16 |
| How impact is measured and why it will work | KPIs 1, 10, 11, 13, 15, 18 against an Analytics v2.1 baseline; pilot ward vs matched wards in the same zone. Why: photos raise fix rates (mySociety, V), named owners with deadlines (GHMC, V), random audits catch fraud apps miss (Gurugram, V), and NMMS shows what happens without verification (V) | §8; §6 |
| Main technical decisions | Integrate, not replace; in-app camera only; server-side checks; offline-first lazy writes; tasks not people; Gujarati-first; AI advisory with mock mode; India hosting in production | §5d; §7b |
| How to run locally | `npm install` → `npm run db:seed` → `AI_MODE=mock npm run dev` → open `http://localhost:3000`; set `AI_MODE=live` and an API key to try live drafts | Appendix |

---

## References

All sources below were opened by the research team unless marked **[snippet]**. Snippet-only sources are leads, not facts.

**SMC official**
- [CMS workflow PDF, 17 Dec 2026](https://www.suratmunicipal.gov.in/OnlineServices/Content/help/SMCComplaintMgtSystemWorkflow.pdf)
- [SMC Complaint Analytics v2.1](http://office.suratmunicipal.org/cms/)
- [CM&A Cell RTI 02.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/02.pdf); [CM&A Cell RTI 09.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Complaint%20Management%20%26%20Analysis%20Cell/09.pdf)
- [Central Zone Citizen Charter 2012](https://www.suratmunicipal.gov.in/Content/Documents/Downloads/CitizenCharter/cz_citizen_charter.pdf); [Citizen Charter index](https://www.suratmunicipal.gov.in/Downloads/CitizenCharter)
- [SWM RTI main.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/main.pdf); [SWM RTI 03.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/03.pdf); [SWM RTI 09.pdf](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Solid%20Waste%20Management/09.pdf)
- [South Zone B RTI 01](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/01.pdf); [02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/02.pdf); [03](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/03.pdf); [10](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/South%20Zone%20B/10.pdf)
- [SWM Statistics](https://suratmunicipal.gov.in/Departments/SolidWasteManagementStatistics); [SWM Home](https://www.suratmunicipal.gov.in/Departments/SolidWasteManagementHome); [Zones](https://www.suratmunicipal.gov.in/Zones/Functions); [Introduction](https://www.suratmunicipal.gov.in/TheCity/Introduction); [Elected Wings](https://www.suratmunicipal.gov.in/Corporation/ElectedWings)
- [WhatsApp chatbot](https://www.suratmunicipal.gov.in/Home/WhatsAppChatbotService); [SMC App](https://suratmunicipal.gov.in/EServices/SMCApp)
- [Biometric tender 15043](https://www.suratmunicipal.gov.in/Contents/News/15043.pdf); [ISD RTI 02](https://www.suratmunicipal.gov.in/Content/Documents/rtiact/Disclosure/Information%20Systems/02.pdf); [Budget Book 2026-27](https://www.suratmunicipal.gov.in/Content/Documents/Departments/Accounts/2026-27/BudgetBookGeneralBoard_2026_27.pdf)
- [Patel 2022 presentation](https://registration.geospatialworld.net/index/media/2022/geosmartindia/presentation/Disruptive-Technology-Enabling-Smart-Cities-Jigar_H_Patel.pdf); [SBM-U Surat presentation 2020](https://sbmurban.org/storage/app/media/pdf/ss/2021/surat.pdf); [NITI Frontier Tech, Surat ICCC](https://frontiertech.niti.gov.in/story/cleaner-cities-healthier-lives-how-surats-iccc-is-advancing-urban-sanitation-and-public-health/)

**National programmes and apps**
- [SBM-U Digital Innovations](https://sbmurban.org/digital-innovations); [SBM-Engineer, App Store](https://apps.apple.com/gm/app/sbm-engineer/id1602100694); [SMC Employee Connect, chrome-stats](https://chrome-stats.com/d/in.smc.ec)

**News on Surat**
- [ThePrint, 12 Feb 2024](https://theprint.in/ground-reports/surats-swachh-sweep-how-diamond-city-went-from-plague-to-podium-in-30-years/1961503/); [DeshGujarat, 11 Dec 2026](https://deshgujarat.com/2026/12/11/throw-garbage-on-roads-in-surat-pay-up-to-rs-500/); [The Blunt Times, 2 Dec 2026](https://theblunttimes.in/smc-officials-ignore-corporators-calls-chairman-warns-of-action/78258/); [The Quint, 2017](https://www.thequint.com/news/india/not-so-clean-ahmedabad-surat-mumbai-cheat-to-top-swachh-bharat-app-ranking-fake-complaints-irregularities)
- [Garvi Gujarat, 21 Sept 2026](https://garvigujarat.co.in/gujarat/news/the-union-strongly-opposes-the-move-by-the-surat-municipal-corporation-to-replace-permanent-recruitment-of-sanitation-workers-with-a-contract-based-system-threatening-to-launch-an-agitation-82285); [IANS, 24 Sept 2026](https://www.socialnews.xyz/2026/09/24/surat-smc-employees-protest-over-contractual-recruitment-gallery/); [Newslaundry, 27 Jan 2025](https://www.newslaundry.com/2025/01/27/no-social-security-paid-less-than-minimum-wage-tribal-workers-toil-to-keep-gujarats-cities-clean); [GSTV, 9 Mar 2026](https://www.gstv.in/news/gujarat/surat/workers-who-worked-in-garbage-collection-for-15-years-in-surat-were-released)
- [DeshGujarat, 16 Oct 2025](https://deshgujarat.com/2025/10/16/surat-civic-body-to-deploy-tractors-for-extra-garbage-collection-during-diwali); [DeshGujarat, 7 Apr 2026](https://deshgujarat.com/2026/04/07/fire-at-khajod-dumping-site-in-surat-rages-for-10-days-residents-threaten-poll-boycott/); [Gujarat Samachar, 4 Jul 2026](https://english.gujaratsamachar.com/news/surat/garbage-dumped-near-smc-office-and-schools-after-udhna-creek-cleaning-raises-concerns-91578295619); [Loktej, 12 Nov 2026](https://english.loktej.com/article/34582/swachh-survekshan-2025-26--ahmedabad-sanand-pair-tops-the-country--surat-secures-second-place)
- [change.org petition](https://www.change.org/p/%E0%AA%B8%E0%AB%81%E0%AA%B0%E0%AA%A4-%E0%AA%AE%E0%AA%B9%E0%AA%BE%E0%AA%A8%E0%AA%97%E0%AA%B0%E0%AA%AA%E0%AA%BE%E0%AA%B2%E0%AA%BF%E0%AA%95%E0%AA%BE-%E0%AA%A8%E0%AA%BE-%E0%AA%95%E0%AB%8B%E0%AA%B0%E0%AB%8D%E0%AA%AA%E0%AB%8B%E0%AA%B0%E0%AB%87%E0%AA%9F%E0%AA%B0%E0%AB%8B%E0%AA%A8%E0%AB%87-%E0%AA%A8%E0%AA%BE%E0%AA%97%E0%AA%B0%E0%AA%BF%E0%AA%95%E0%AB%8B-%E0%AA%A8%E0%AB%80-%E0%AA%AB%E0%AA%B0%E0%AA%BF%E0%AA%AF%E0%AA%BE%E0%AA%A6%E0%AB%8B%E0%AA%A8%E0%AA%BE-%E0%AA%93%E0%AA%A8%E0%AA%B2%E0%AA%BE%E0%AA%88%E0%AA%A8-%E0%AA%AA%E0%AB%8B%E0%AA%B0%E0%AB%8D%E0%AA%9F%E0%AA%B2%E0%AA%AE%E0%AA%BE%E0%AA%82-%E0%AA%B8%E0%AA%BE%E0%AA%AE%E0%AB%87%E0%AA%B2-%E0%AA%95%E0%AA%B0%E0%AB%80%E0%AA%8F/u/34543633) (content is advocacy, P)

**Benchmarks**
- [NYC MMR FY2026, DSNY](https://www.nyc.gov/assets/operations/downloads/pdf/mmr2026/dsny.pdf); [FixMyStreet Pro manual](https://fixmystreet.org/pro-manual/print/); [mySociety, photos and fixes](https://www.mysociety.org/2020/11/16/do-photos-help-resolution-of-fixmystreet-reports/)
- [Telangana Today, GHMC GVPs](https://telanganatoday.com/ghmc-adopts-new-approach-to-eliminate-garbage-vulnerable-points); [Siasat, GHMC fake attendance](https://www.siasat.com/hyderabad-fake-attendance-scandal-uncovered-in-ghmc-3046613); [Telangana Today, panchayat photo fraud](https://telanganatoday.com/panchayat-secretaries-mark-attendance-with-cms-photos-shirtless-selfies-on-facial-recognition-app)
- [Business Today, Gurugram](https://www.businesstoday.in/technology/artificial-intelligence/story/think-ai-can-hide-the-truth-how-2-gurugram-municipal-workers-lost-their-jobs-over-digital-fraud-540865-2026-07-03); [Gujarat Samachar, AMC CCRS 2.0](https://english.gujaratsamachar.com/news/gujarat/ai-powered-ccrs-2-0-ahmedabad-civic-body-to-monitor-complaint-redressal-curb-premature-closures-38442642280.html); [Elets, Indore](https://egov.eletsonline.com/?p=107399)
- [TNIDB, Chennai draft concession](https://tnidb.tn.gov.in/media/filer_public/cb/ea/cbea4c13-a9e0-4ed8-8ffb-cb6bc504fe01/vol_iia_dca_pkgii_21062019.pdf); [Free Press Journal, BMC GVPs](https://www.freepressjournal.in/mumbai/mumbai-bmc-eliminates-49-garbage-vulnerable-points-installs-cctv-cameras-at-73-dumping-prone-locations); [South First, Kerala](https://thesouthfirst.com/kerala/how-digitalisation-will-help-kerala-soon-become-indias-first-zero-waste-state/)
- [Asia Economy, Seoul CCTV](https://view.asiae.co.kr/en/article/2024102815205607979); [Financial News, Dobong](https://en.fnnews.com/news/202604161813585260)

**Workers, field UX, AI and GIS**
- [Undark, Chandigarh](https://undark.org/2022/05/02/in-india-digital-snooping-on-sanitation-workers/); [Down To Earth, NMMS](https://www.downtoearth.org.in/governance/rural-ministry-backtracks-on-digital-first-attendance-system-for-mgnregs-workers-after-misuse-and-manipulation-instances)
- [Android offline-first](https://developer.android.com/topic/architecture/data-layer/offline-first); [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/); [Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/)
- [TACO paper](https://ar5iv.labs.arxiv.org/html/2003.06975); [arXiv 2511.07325, GVP monitoring](https://arxiv.org/abs/2511.07325); [arXiv 2401.14719, pLitterStreet](https://arxiv.org/abs/2401.14719)
- [Sarvam STT docs](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe.md); [Sarvam pricing](https://www.sarvam.ai/api-pricing); [AI4Bharat Vistaar](https://github.com/AI4Bharat/vistaar); [SraVaani, arXiv 2608.08235](https://arxiv.org/abs/2608.08235); [MILU](https://arxiv.org/html/2411.02538v3); [ASHABot](https://arxiv.org/html/2409.10913v3)
- [Claude API pricing](https://platform.claude.com/docs/en/about-claude/pricing); [IndiaAI Ready Reckoner](https://compute.indiaai.gov.in/files/Ready-Reckoner.pdf)

**Law and policy**
- [DPDP Act 2023](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf); [DPDP Rules 2025](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf); [Inc42, DPDP phase dates](https://inc42.com/buzz/dpdp-act-implementation-meity-opens-consent-manager-registration-portal/)
- [CERT-In Directions 2022](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf); [CERT-In guidelines 2023](https://www.cert-in.org.in/PDF/guidelinesgovtentities.pdf); [NewsX, AI-use restriction](https://www.newsx.com/business/using-unapproved-ai-tools-in-government-offices-heres-what-new-advisory-says-242809/)
- [RTI Act](https://cic.gov.in/sites/default/files/RTI-Act_English.pdf); [SCC Online, IS 17802 mandate](https://www.scconline.com/blog/post/2023/05/12/ministry-of-social-justice-and-empowerment-notified-rights-of-persons-with-disabilities-amendment-rules-2023-legal-news/); [IndiaLaw, draft RPwD Rules 2026](https://www.indialaw.in/blog/regulatory/rpwd-amendment-rules-2026/)

**Snippet-only sources cited [snippet]**
- SMC and Surat: [data.gov.in post on CMS escalation](https://community.data.gov.in/?p=109230); [Employee Connect, Play Store](https://play.google.com/store/apps/details?id=in.smc.ec&hl=en_IN); [Employee Connect, AppBrain](https://www.appbrain.com/app/smc-employee-connect/in.smc.ec); [SMC app reviews, Play Store](https://play.google.com/store/apps/details?id=in.smc); [Business Standard, 2016 muster](https://www.business-standard.com/article/pti-stories/smc-to-use-app-to-monitor-sanitation-workers-116111700484_1.html); [DNA, D2D weight padding](https://www.dnaindia.com/india/report-now-garbage-scam-unearthed-in-surat-1288145)
- Swachhata: [sbmurban.org Swachhata page](https://sbmurban.org/swachhtha-app); [SS 2025-26 Toolkit](https://sbmurban.org/storage/app/media/pdf/SS-2025-26-Toolkit.pdf)
- Benchmarks: [Hans India, GHMC 2016](https://www.thehansindia.com/posts/index/Telangana/2016-10-14/Tall-claims-dumped/258592); [Logical Indian, BBMP](https://thelogicalindian.com/news/bbmp-sahaaya-app); [Millennium Post, MCD-311](https://www.millenniumpost.in/delhi/lop-raja-iqbal-singh-claims-mcd-app-failed-537701); [The News Minute, Bengaluru blackspots](https://www.thenewsminute.com/karnataka/waste-in-bengaluru-whats-creating-all-those-garbage-blackspots); [CivicPlus, Cityworks connector](https://www.civicplus.help/seeclickfix/docs/seeclickfix-connect-for-cityworks); [MSO factsheet](https://www.mnd.gov.sg/docs/default-source/mnd-documents/cos2019/mso_factsheet_smarter_services_for_residents_with_residents.pdf); [NYC PMMR 2023](https://www.nyc.gov/assets/operations/downloads/pdf/pmmr2023/dsny.pdf); [Dallas bulletin](https://content.govdelivery.com/accounts/txdallas/bulletins/3ff46f2); [eWeek, AI CCTV](https://www.eweek.com/news/ai-cctv-illegal-dumping/); [mySociety, data misuse statement](https://www.mysociety.org/2024/02/06/statement-from-mysociety-regarding-misuse-of-fixmystreet-data/)
- Workers: [The Wire, NMMS](https://thewire.in/labour/two-photos-or-no-pay-how-the-nmms-app-has-reduced-mgnregs-to-a-farce); [The Wire, sanitation surveillance](https://thewire.in/labour/how-digital-snooping-on-sanitation-workers-is-worsening-their-struggles); [ThePrint, AP face attendance](https://theprint.in/india/governance/efficiency-vs-privacy-threat-andhra-govt-employees-spar-over-facial-recognition-attendance-app/1352076); [Free Press Journal, Bhopal](https://www.freepressjournal.in/bhopal/bhopal-news-1000-bhopal-municipal-corporation-workers-threaten-strike-over-15-day-salary); [New Lines, ASHA app load](https://newlinesmag.com/reportage/indias-digital-health-push-is-overworking-its-front-line-women/)
- Field UX and AI: [Google touch-target guidance](https://support.google.com/accessibility/android/answer/7101858); [GIGW accessibility](https://guidelines.india.gov.in/accessibility-guidelines-and-attributes/); [Noto Sans Gujarati UI](https://notofonts.github.io/noto-docs/specimen/NotoSansGujaratiUI); [UX4G typography](https://www.ux4g.gov.in/foundations/typography); [Medhi et al., ToCHI](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf); [Microsoft Research, CHI 2013](https://www.microsoft.com/en-us/research/?p=287); [phone GPS error study](https://edisciplinas.usp.br/mod/resource/view.php?id=4353254); [Smartprix, tablet without GPS](https://www.smartprix.com/tablets/samsung-galaxy-tab-a11-4gb-64gb-lte-ppd16iyt6v02); [EgoBlur](https://facebookresearch.github.io/projectaria_tools/docs/open_models/egoblur); [arXiv 2308.13093, blurring recall](https://arxiv.org/pdf/2308.13093v2.pdf); [Ultralytics licence](https://www.ultralytics.com/license); [arXiv 1704.02602, perceptual hashing](https://arxiv.org/pdf/1704.02602)
