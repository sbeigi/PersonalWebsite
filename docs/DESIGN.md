# A1 — Design Brief

- Date: 2026-11-20
- Brief mode: **production brief**.
- Product scenario: personal engineering portfolio and multilingual technical publication.
- Requested deliverable: design brief only, for task A1.
- Handoff status: **Planner-ready** for design mechanics; ready to inform the separately requested A2 homepage preview. Owner visual approval remains pending under the project plan.
- Authority: [PROJECT_PLAN.md](PROJECT_PLAN.md), especially sections 1, 3–6, 8, 10 and 12–14. This document defines presentation and behavior within that scope.
- Skill: `web-ui-designer`; its modes, handoff contracts, brief template and quality checklist were read. Other installed frontend skills were inspected through the available skill catalogue and are reserved for their respective later tasks.
- Evidence: `inputs/Resume_FA.pdf` was read by text extraction. Dates and chronology affected by PDF reading order remain unverified; no visual recreation of the resume is intended.

## 1. Goal and audience

Present Siavash MohammadBeigi as a senior .NET backend engineer, software architect and technical leader through inspectable engineering work and readable original technical content. The brand statement from the approved plan is “Designing scalable, reliable, and maintainable distributed systems.” Localized copy remains subject to editorial review.

Primary audiences are senior engineers and architects evaluating technical depth, recruiters evaluating experience, and prospective consulting or collaboration partners. The primary homepage action is **Explore engineering work**; the secondary action is **Contact for collaboration**. Article pages prioritize reading; resource pages prioritize understanding a resource before downloading. Newsletter signup follows demonstrated value rather than interrupting the first visit.

Trust comes from explicit roles, public-safe case narratives, original examples, reviewed career history and verified external profiles. Density is moderate on discovery pages and high but controlled within reading and admin surfaces.

### Resume-derived editorial draft — not publication approval

| Evidence in the Persian resume | Design implication | Review needed |
|---|---|---|
| Senior backend work on credit-scoring and banking systems | Lead with backend engineering and reliability; allow case studies organized around a technical problem | Approve public wording, employers, project naming and confidentiality boundaries |
| Service integration and data-inquiry work | Case studies need explicit role, tradeoffs and a public-safe diagram slot | Approve any architecture or operational detail before display |
| Technical team guidance and technical management | Include leadership as a career theme supported by descriptions | Confirm precise role titles and periods |
| SQL Server teaching | Include teaching alongside career and education | Confirm institution wording and dates |
| .NET/C#, APIs, data platforms, distributed systems and observability | Organize technical profile into expertise groups linked to relevant work | Review grouping; avoid proficiency scores |
| Resume header and biography use different experience counts | Do not put a numeric years-of-experience badge in the preview | Owner resolves current experience count |
| Operational metrics, overlapping roles and education date ranges | Provide evidence/period fields in editorial templates, not prefilled public claims | Verify context, dates, source and permission |

Do not copy private contact details, demographic fields or resume reference identifiers into the website. A LinkedIn URL in a resume is a candidate identity link, not verification of current ownership. No English resume, approved portrait, logo, article body or downloadable resource was supplied in the inputs reviewed.

Assumptions: use a text wordmark, text-led identity and reviewable placeholders until assets are approved; propose Persian as the initial preview locale. Out of scope for A1: application code, working page previews, technical stack changes and expansion of the approved roadmap.

## 2. Design direction

**Engineering editorial dossier:** a quiet, type-led publication in which work is presented as structured evidence. Large headings establish identity; thin rules, section numbers and compact metadata establish rhythm. A selected case-study row is the first proof object, followed by readable article entries. Use wide whitespace around dense technical content rather than covering every item with a card.

Use one restrained teal accent for actionable elements and selected states. Dark and light modes share the same hierarchy. Diagrams explain decisions; they are never invented depictions of a private production system. Avoid animated terminals, skill meters, stock code screenshots, employer logo walls without permission, gradients and ornamental dashboards. A portrait may later occupy a modest About-page slot; the homepage must work without it.

## 3. Information architecture and content order

Public navigation: name/wordmark → Home; main destinations **Work, Articles, Resources, About**; visible Contact action; language and theme controls. Newsletter belongs in contextual article endings and the footer. Admin is accessed directly, outside public primary navigation. Footer includes navigation, verified social links, RSS and a plain privacy explanation near data collection; privacy presentation does not imply an additional approved route.

| Route | Content order and primary action |
|---|---|
| `/{locale}` | Identity and positioning → selected engineering work → latest reviewed articles → expertise backed by links → selected resources → short collaboration invitation → newsletter/footer |
| `/{locale}/about` | Short bio → current professional focus → career timeline → technical profile → teaching and education → contact |
| `/{locale}/projects` | Page purpose → topic filters → case-study rows → pagination; open a case study |
| `/{locale}/projects/{slug}` | Context/role summary → problem → constraints → architecture and alternatives → approach/challenges → verified outcomes → related reading/contact |
| `/{locale}/articles` | Heading and description → search/categories/tags → article list → pagination/RSS; open an article |
| `/{locale}/articles/{slug}` | Breadcrumb → title/excerpt/author/dates → contents → body/code/diagrams → references → related articles → newsletter |
| `/{locale}/resources` | Purpose → search/filter → resources with version/license/format → pagination |
| `/{locale}/resources/{slug}` | Summary → format/version/license/size → requirements and usage → download → version history and related content |
| `/{locale}/newsletter` | Value and topic expectations → email and consent → confirmation guidance; unsubscribe/preferences when applicable |
| `/{locale}/contact` | Collaboration context → form → verified alternative professional links → privacy explanation |
| `/admin` | Authentication/MFA → content-oriented workspace: profile, projects, articles, resources/media, translations, SEO, subscribers, contacts and minimal analytics |

Only published, reviewed translations appear in language-specific lists. Navigation labels are fully localized. Language selection retains an equivalent page where a reviewed translation exists. Otherwise explain that the translation is unavailable and offer the target-language section index; never silently substitute an article in another language. Missing content in a locale is an honest empty state. Localized metadata, canonicals and reciprocal hreflang refer only to actual available pages.

## 4. First viewport and page specifications

### Home

Desktop reference at 1440px: 72px header; 1200px centered content with generous outer margins. Intro uses an eight-column text region and a four-column professional-focus aside, within a twelve-column rhythm. Display name, role, a concise two-line positioning statement, Work CTA and secondary Contact link. The aside carries three linked topics, not fabricated statistics. A thin rule and the beginning of the selected-work section should be visible around a typical 900px-high viewport; do not force a viewport-height intro.

Mobile reference at 390px: 64px header, 20px inline gutters; identity, role, statement, primary action, secondary link, then focus links and selected work. At 320px use 16px gutters. Natural text flow takes priority over showing a fixed amount above the fold. Preserve the primary action without a large decorative image. In previews, label unpublished material “نمونه برای بررسی” or its reviewed locale equivalent; omit empty achievement counters.

### About and career

Desktop: two-thirds width for bio/timeline, one-third for expertise navigation. Each career entry has role, organization if approved, period, responsibilities and related public work. Teaching and education follow in distinct sections. Mobile: one chronological column, dates adjacent to headings, expertise after the timeline. No timeline animation or inference that overlapping roles are errors. Only show exact dates after review.

### Projects and case study

Index uses wide editorial rows: title, one-sentence problem, role/domain metadata and an explicit read link; optional small approved diagram thumbnail. Desktop can pair a featured entry with a compact summary aside; mobile stacks all information. Filters wrap and show selected state plus Clear filters.

Detail uses a 720px reading column and an optional desktop contents rail. At the top show what the project was, the owner's precise role and which information is public. Outcomes include context and evidence; omit unverified numbers. Diagram expands through an accessible viewer or links to a readable full-size version; mobile diagrams have a labeled local scroll area and text explanation. Separate observed results from proposed improvements.

### Articles

Index: desktop article rows with title, excerpt, topic, locale, dates and optional reading estimate derived from actual content. Search stays near the heading; filter controls stay visible with result count. Mobile: search then wrapping filters and one-column rows; no horizontal card carousel. Preserve search state when returning from a detail page.

Detail: large wrapping title, author, publication/update labels and concise excerpt. Reading width 680–720px; desktop contents rail 200–240px; mobile uses an expandable contents control before the body. Include copyable code with language labels, syntax colors for both themes, references and related content. Long code scrolls locally; narrative text never scrolls horizontally. Mermaid diagrams require an accompanying explanation. Reserve media aspect ratios to avoid shifting text during reading.

### Resources

Index: desktop two-column resource panels where compact comparable metadata is useful; mobile single column. Every item shows title, description, file format, version and license. Detail shows requirements and usage before download, plus file size, update date, attribution and checksum when available. Download CTA is paired with the exact resource version; unavailable or quarantined files show an explanation and no active download. No newsletter requirement for accessing public resources.

### Newsletter and contact

Newsletter is a narrow single-column form in both layouts. Consent is explicit and unchecked. Submission moves to “check your email,” not “subscribed,” until confirmation. Handle valid, expired and already-used confirmation links with clear next steps. Unsubscribe is easy to find and confirms the outcome; expired links offer recovery without exposing subscriber data.

Contact desktop: explanatory text beside a bounded form; mobile: short introduction then form. Fields: name, email, subject and message, with required markers and nearby privacy explanation. Preserve entries after validation or network failure; success confirms receipt without promising response times. Abuse challenges, when needed, need an accessible alternative. Never publish submitted messages or reveal a private email address from the resume.

### Admin

Desktop: 240px navigation rail and main work area; mobile: labeled menu drawer, full-width content and stacked action controls. Lists expose title, locale, publication state, updated time and edit/preview actions. Dense tables become labeled rows on mobile; horizontal scrolling is reserved for inherently tabular comparisons.

Editor: title/locale/excerpt/body first, then taxonomy/media and SEO; desktop may place publication controls in a side panel, mobile moves them after the main fields with an accessible action bar. Translation status is explicit per locale. Preview clearly indicates draft status. Show save-in-progress, saved time, validation failures and unsaved changes before navigation. On a conflicting update, preserve the local draft and offer reload/reconcile rather than silently overwrite.

MVP supports draft, review, published and archived states with preview; reserve scheduled-state styling and explanatory treatment for when scheduling is available per the roadmap. Disabled scheduling must not appear functional. Revision history is exposed where supported. Uploads show progress, validation, scanning/unavailable states and retry. Authentication includes sign-in, MFA challenge, recovery and session expiry; preserve editing context safely after reauthentication. Subscriber and contact views are private and show only necessary data. Analytics placeholders say “No data yet,” never fabricated traffic.

## 5. Visual system and tokens

Proposed tokens are design decisions for review, not claims of measured accessibility compliance.

| Role | Light | Dark |
|---|---|---|
| Canvas | `#F8FAFC` | `#0B1120` |
| Surface | `#FFFFFF` | `#111C2E` |
| Primary text | `#0F172A` | `#F1F5F9` |
| Secondary text | `#475569` | `#B6C2D2` |
| Accent/link | `#0F766E` | `#5EEAD4` |
| Filled CTA background / text | `#0F766E` / `#FFFFFF` | `#5EEAD4` / `#0B1120` |
| Decorative separator | `#CBD5E1` | `#334155` |
| Interactive control outline | `#64748B` | `#94A3B8` |
| Focus ring | `#1D4ED8` | `#93C5FD` |
| Error text | `#B91C1C` | `#FCA5A5` |
| Success text | `#166534` | `#86EFAC` |

Status always includes text or an icon with an accessible name. Separators are not the sole boundary for interactive controls. Hover adds underline or a subtle surface change; pressed/selected state adds a visible marker. Disabled controls retain readable labels and explain unmet requirements when relevant.

Typography proposal: **Vazirmatn** for Persian UI and prose; **Inter** for English/Turkish UI and prose; **JetBrains Mono** for code. Confirm font assets, licensing and complete locale glyph coverage before implementation. Fallbacks use local sans-serif/monospace fonts. No font dependency is added in A1.

| Token | Desktop | Mobile |
|---|---|---|
| Display | 56px / 1.2, weight 600 | 36px / 1.35 |
| Page heading | 40px / 1.3 | 30px / 1.4 |
| Section heading | 28px / 1.4 | 24px / 1.5 |
| Body | 18px / 1.75 Latin; 1.9 Persian | 17–18px, same language rhythm |
| Metadata / controls | 14px / 1.6; controls 16px | Same, with touch-sized containers |
| Code | 14–15px / 1.65 | 14px / 1.65 |

Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96px. Section spacing: 80–96px desktop, 48–64px mobile; related text and metadata use 8–16px. Controls: minimum 44px comfortable height; inputs usually 48px. Radius: 6px controls, 10px panels, fully rounded only for compact tags. Borders: 1px; avoid nested bordered panels. Shadows reserved for floating menus/dialogs. Media: diagrams with captions and real approved artifacts; no decorative hero image requirement. Icons: consistent simple stroke style, paired with text for unfamiliar actions.

## 6. Components and UI states

| Component | Required behavior and states |
|---|---|
| Header and mobile navigation | Current section marker, labeled theme/language controls; drawer closes on selection/Escape, traps focus while open and restores it |
| Theme selector | System default, light and dark options; selection visible and preserved; both modes use the same content hierarchy |
| Content entry / resource panel | Clear title link, supporting metadata, visible focus; avoid nested interactive links and ambiguous whole-row actions |
| Search/filter/pagination | Query, selected filters, count, clear action; loading without layout jumps; no results explains how to broaden query; error has retry |
| Body/code/diagram | Semantic headings, captions, references, copy confirmation; failed media retains explanation and alt text |
| Forms | Persistent labels, required markers, field help, validation, submitting, success, server/network error and rate-limit recovery; prevent accidental duplicate submits |
| Empty state | Distinguish no published content, no matching results, unavailable translation and service failure; offer the appropriate next action |
| Loading | Reserve known layout; use skeletons only where helpful, never fake content; announce completion without repetitive live updates |
| Dialog / destructive action | Explain effect, clear Cancel and action labels, logical keyboard focus; restore focus after dismissal |
| Admin save / publication | Draft/review/publication badges, preview, saved time, failed save and conflict recovery; archive requires an explicit action |
| Upload / download | File validation, progress, availability and retry; success only after actual completion; expired download offers a fresh authorized attempt |

User-facing errors are short, localized and actionable. Never expose backend traces or sensitive data. Ordinary browsing failures do not blank the entire site. A missing or archived public page has a clear not-found view and links to its section index.

## 7. Motion and interactions

Use 120–180ms color/opacity transitions for feedback. Menus may use a short restrained transition; content must remain accessible without animation. No scroll hijacking, autoplay, parallax or artificial typing. In-page headings scroll with enough offset to remain visible below the header. Reduced-motion preference removes movement and smooth scrolling. Hover never reveals essential information unavailable to touch or keyboard users. Copy/link feedback is brief and announced without moving focus.

## 8. Responsive and multilingual behavior

- Mobile: below 768px, single column, 16–20px gutters, compact header and menu drawer. Actions wrap or stack; full-width primary form action where useful.
- Tablet: 768–1023px, 24–32px gutters; avoid cramped contents rails, use expandable contents; allow two resource columns only when text fits.
- Desktop: from 1024px, up to 1200px content width, 32–48px minimum gutters; reading widths stay bounded. Header may collapse earlier if translated labels overflow.
- Verify design examples at 320, 390, 768, 1024 and 1440px; layout follows content fit, not device labels alone.
- `fa` is RTL; `en` and `tr` are LTR. Mirror navigation, alignment and directional arrows; preserve logo, playback/non-directional symbols and code semantics.
- Code, URLs, email, checksums and technical identifiers remain LTR in isolated runs. Persian paragraphs containing .NET, C# and version strings retain correct punctuation order. Diagrams retain their meaningful topology and receive localized captions.
- Localize labels, dates, validation, reading estimates and status text. Dates derive from a single underlying timestamp; proposed Persian calendar display needs owner confirmation. Version numbers and filenames retain their exact representation.
- Never clip titles to a fixed hero height. Turkish and English compound words wrap safely; Persian text keeps natural spacing and shaping. Tags and breadcrumb paths wrap; small-screen breadcrumbs may collapse intermediate segments accessibly.
- At text zoom and 400% browser zoom, preserve reading and actions without page-level horizontal scrolling; code and genuinely wide data can scroll locally.

## 9. Accessibility and quality constraints

Target WCAG 2.2 AA. Check all real text/background combinations for 4.5:1 normal text and 3:1 large text; interactive boundaries and focus indicators need appropriate 3:1 contrast. Tokens are candidates until checked in rendered states. Color never carries the sole meaning.

Provide a skip link, named landmarks, one page H1, logical headings and predictable tab order matching reading order in each locale. All controls work by keyboard. Focus uses a visible 2px ring with 2px offset and is not hidden by sticky UI. Aim for 44×44px touch areas with adequate separation. Use native links and buttons for their respective actions.

Forms have explicit labels, autocomplete where useful, connected help/error text and an error summary on failed submission. Move focus intentionally to the summary; preserve input. Status messages use restrained announcements. Images get useful alt text, diagrams get prose equivalents, code remains selectable. Avoid images of text. No essential action depends on drag, hover or animation.

Future validation targets remain those of the plan: Lighthouse performance 90+, accessibility 95+, SEO 95+, and field LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 where field data exists. These are future acceptance criteria, not A1 measurements. Use semantic indexable headings, author/date attribution and actual localized metadata. Design includes no promise of ranking or AI-search inclusion.

## 10. Handoff, unknowns and review

### Deliverable and readiness

This brief specifies positioning, IA, first viewport, tokens, page layouts, states and locale rules. It is ready to guide A2's homepage design preview with disclosed placeholders. It does not establish visual approval or completion of A2. When technical planning is separately requested, pass these rules to `frontend-design-planner`; later implementation should preserve them through `frontend-implementation` after the plan's design gate.

### Owner decisions and input needs

| Decision/input | Current assumption | Effect |
|---|---|---|
| Visual direction, palette, font pair and initial theme | Editorial dossier; system theme; Persian A2 preview | Review in A2 before main implementation |
| Exact Persian name and professional title translations | Retain approved Latin spelling until reviewed | Final public identity copy |
| Resume chronology and experience count | No numeric experience badge; dates unverified | Final career content |
| Public project narratives and operational metrics | Explicit review placeholders; no internal details | Case-study publication, not A2 layout work |
| Portrait, professional links and publishable media | Text wordmark and no portrait; links await verification | Final media/link assets |
| Actual articles, resources, licenses and translations | Honest empty states or visibly labeled review examples | Content population and launch readiness |
| Calendar conventions and primary arrival locale | Persian preview; locale-specific date proposal | Final locale behavior |
| Newsletter promise and contact privacy/retention copy | Explain consent; no invented cadence or response promise | Final forms and publication copy |

These missing inputs do not block drafting a design preview with labeled placeholders. They do block presenting the corresponding claims or assets as approved public content.

### A1 review performed

Checked the brief against the skill checklist and relevant plan requirements: ten-section structure, every public route and admin covered, light/dark tokens, mobile/desktop layouts, RTL/LTR behavior, form/content states, confidentiality and owner unknowns. No application code or A2 preview was created. Runtime, contrast, accessibility and performance checks require a rendered implementation and were not claimed as passed.

### Suggested exact A2 prompt

> تسک A2 فایل docs/PROJECT_PLAN.md را اجرا کن. با استفاده از docs/DESIGN.md و Skill web-ui-designer یک پیش‌نمایش مشخص و قابل بررسی از صفحه اصلی برای دسکتاپ و موبایل، فارسی RTL و نمونه انگلیسی LTR، در حالت روشن و تیره تهیه کن. محتوای تأییدنشده را با برچسب نمونه نمایش بده و ادعای حرفه‌ای یا آمار نساز. فقط A2 را انجام بده، وضعیت را در docs/EXECUTION_STATUS.md ثبت کن و پس از ارائه پیش‌نمایش برای بررسی بصری مالک متوقف شو؛ وارد A3 یا پیاده‌سازی اصلی نشو. گزارش نهایی کوتاه و فارسی باشد.

## Historical A2 revision — rejected and undone

A1 is completed and approved, as confirmed by the owner. Its product, IA, accessibility, locale, privacy and architectural decisions remain the baseline. The previous A2 was undone and rejected for generic presentation, excessive whitespace, weak hierarchy and vague/robotic Persian. This revision affects homepage composition (section 4), visual treatment (sections 2/5) and preview handoff (section 10) only. The existing A1 text above is retained as the approved baseline; the following are PROPOSED homepage alternatives, not replacement approvals.

### Design plan before preview construction

Both proposals retain A1's teal, slate, light/dark support, Vazirmatn Persian type, Inter Latin type, text identity and primary work CTA. Only the arrangement, emphasis and density differ. Common token roles: canvas #F8FAFC, ink #0F172A, secondary #475569, teal #0F766E, pale teal #E3F1EF, white #FFFFFF. Dark equivalents retain the A1 values. No extra framework, backend or product routes.

**A — امضای مهندس (PROPOSED):** a personal, typographic masthead; right-aligned Persian identity and concise first-person introduction on the right, a compact service-boundary teaching diagram on the left, followed immediately by a wide work summary. Name 68px desktop/44px mobile (38px at 320px); body 18px/1.9. Quiet controls and soft curved technical paths give the name the visual lead. Strength: recognizable individual identity and quick introduction. Tradeoff: the project is a second reading step.

```text
[ identity                 navigation ]
[ service-boundary visual | name / role / bio / work CTA ]
[ featured work: role / problem / inspectable summary    ]
```

**B — پروژه در کانون (PROPOSED):** compact personal masthead above an asymmetric field: a narrow biography column on the right, a large project title and responsibility map on the left. The work itself carries the visual weight; the same identity remains visible in the header. Name 38px desktop/32px mobile; project heading 56px desktop/40px mobile (36px at 320px); body 18px/1.9. Teal project surface and slate role bands create structure without a repeated card grid. Strength: concrete experience is visible sooner and hiring readers can inspect the role quickly. Tradeoff: less emphasis on the personal name and denser first impression.

```text
[ personal name / role             navigation ]
[ large featured project + role map | short biography ]
[ project explanation / expandable responsibilities  ]
```

Plan critique: two palette swaps of the same split hero would not answer the brief. A uses identity as the dominant object and work below; B moves the featured work into the hero and makes biography supporting material. Removed uppercase eyebrows, repeated hairline sections, equal cards and large empty focus columns. Technical visuals explain integration boundaries or responsibility categories; neither depicts a real private system.

### Copy and visual quality requirements

- Use concrete first-person Persian: what the owner builds and what their role was. Avoid slogans such as «سیستم‌هایی که برای رشد، قابل اتکا می‌مانند» and abstract CTAs such as «کاوش در تجربه‌های مهندسی»; use «دیدن پروژه» and «نقش من در پروژه».
- Resume supports backend banking/credit-scoring development, data-inquiry integrations, architecture and small-team technical guidance. Keep career dates and operational metrics out of these proposals pending verification. Public project wording still needs owner review.
- Use one meaningful heading hierarchy; natural Persian shaping and line breaks; no justified text, tiny metadata or decorative English labels. Preserve readable mixed .NET/C# strings with bidi isolation.
- Do not fill whitespace with decoration. At 1440×900 the identity, primary action and featured-work context must be visible. On mobile show identity and action before the visual; no fixed hero height or clipped titles.
- Preview only Hero, Featured Work and enough supporting identity to judge direction. No article/resource placeholders, fake metrics, live dashboard, decorative code or manufactured outcomes.

### A2 acceptance criteria and handoff

1. Two local standalone concepts, both visibly **PROPOSED / پیشنهادی**, with different composition and hierarchy; neither selected automatically.
2. Persian RTL at 320/390/768/1440px; no page-level horizontal overflow. Design uses logical layout properties and isolated technical terms for future en/tr. This revision does not supply reviewed translations.
3. Both themes available; primary links, navigation, theme toggle and expandable project role work without an application backend. No form submissions or personal contact disclosure.
4. Technical figures have captions/text equivalents and explicitly say they are conceptual. Claims trace to the resume; no unverified numbers or private system details.
5. Visible keyboard focus, semantic headings, native keyboard-operable controls, readable contrast and reduced-motion support. Run static/asset checks and available rendered checks; report any unavailable browser checks honestly.
6. Record delivery as In review; A2 approval remains pending. Stop before A3/B1. Owner chooses A, B, requests revision or rejects both.

Preview entry: `previews/A2/index.html`; standalone files `concept-a.html` and `concept-b.html` in the same directory. Open index directly in a browser; no build or server is required. Theme and viewport controls belong to the review interface, not future product scope.

### Preview validation actually performed

- `node --check` passed for `concepts.js`; the review-page inline script also parsed successfully.
- HTML parser checks passed for one H1 per page, unique IDs, local anchors, linked assets and `fa`/RTL attributes on all three pages. Font assets are local and retain their license files.
- Simulated DOM checks passed for light/dark initialization and toggling, theme accessible label update, role expansion and review concept/theme/width controls. This does not substitute for browser interaction checks.
- Calculated primary contrast pairs passed 4.5:1: light ink/canvas 17.06, secondary/canvas 7.24, white/teal 5.47; dark ink/canvas 17.19, secondary/surface 9.47, dark CTA text/teal 12.73. Opacity, focus and every rendered state have not been exhaustively audited.
- Browser discovery returned ?browser access host is unavailable?. Rendered screenshots, physical viewport overflow checks, keyboard and visual QA could not be completed in this environment. Responsive rules exist for 320/390/768/1440px but are not claimed as visually verified. Owner review and rendered QA remain pending.
- Both concepts remained PROPOSED at the historical handoff. The owner subsequently rejected and undid them. Their implementation and checks below are historical, not evidence for the current preview.

## A2 — reference-led Quiet Luxury (visual direction approved)

Current approval supersedes historical proposed labels: owner explicitly approved A1 and A2 direction in the A3.1 request on 2026-11-20. Minor A2 polish is non-blocking. A1 decisions remain preserved.

### A2-Polish implementation note

Owner approved the overall layout, palette and Quiet Luxury direction, with final approval pending targeted polish. Added a dedicated high-fidelity glass-panel `.NET` hero asset (1536/768px WebP), original non-AI portrait (960×1280 plus 640px derivative), responsive native image sizes, a 320px desktop portrait and a two-column About grid with CTA adjacent to its text. Kept the existing nav, SM monogram, palette, hero split and three-project composition. Updated requested hero copy, Persian body/nav/card scale, padding and local interaction states. Claims remain limited to existing resume themes.

The checkout is an isolated HTML preview, with no Next.js project or `public/images/`; actual sources are under `src/resource/`. Native `srcset`/`sizes` is used without starting B1. Source README identifies `about` portraits as AI re-rendered; the unaltered original was chosen to preserve likeness. Original 960px asset is copied unchanged; 640px derivative is only resized.

Browser QA remains incomplete: browser host unavailable, native tab selection failed with unavailable coordinate geometry, and screenshot capture returned a different application. No reliable screenshots, console/network inspection or rendered overflow results are claimed. Dedicated artwork matches the reference's materials and motifs, but exact scene arrangement differs; the more prominent portrait makes About taller. Final desktop/mobile visual approval remains pending. No A3, B1 or backend work started.

**Current status (2026-11-20): A2 visual direction approved by owner; minor polish is non-blocking.** Earlier implementation and QA notes record historical handoffs. A1 is approved and preserved above the A2 sections. The latest owner instruction requests one reference-led preview, superseding the historical two-concept request for this execution. The approved project plan is unchanged; A3, B1 and backend remain unstarted.

### Authority and reference interpretation

Primary source: `design/quiet-luxury-reference.png`, visually inspected before implementation. Deliverable: an isolated homepage preview in `previews/A2/`, not the production application. Preserve A1's product scope, IA, privacy, locale policy and approval gate. The reference controls this proposed homepage's composition and palette.

- Narrow masthead: personal name/gold monogram on the right; central navigation; language/theme controls on the left.
- Split hero: substantial right-aligned Persian copy and actions on the right; translucent architectural planes, dotted orbit and four expertise motifs on the left. The illustration is conceptual, not a real system diagram.
- Horizontal about band: portrait on the right, bio in the middle, disclosure on the left. The owner confirmed `src/resource/siavash-avatar-512.webp` is their real photograph and requested its use. The preview now uses a byte-identical local copy, replacing the labeled placeholder. The fictional reference face is never used.
- Three featured-project text/thumbnail compositions. Actual resume themes replace invented reference names; no numeric achievements or operational details are included.
- Mobile: collapsible nav; hero copy before reduced illustration; four expertise columns; bio before portrait/disclosure; stacked project cards. Tablet cards use artwork above the summary.

### Compact tokens and layout

| Role | Proposed value |
| --- | --- |
| Warm ivory | `#F8F4EE` |
| Paper | `#FCF9F4` |
| Deep ink | `#182324` |
| Secondary text | `#626462` |
| Teal | `#164E4B` |
| Gold | `#896637` |
| Rules | `#DFD5C8` |
| Type | Existing local Vazirmatn variable font; 16px body; hero 36–56px desktop, 42px mobile / 37px at 320px. System Georgia for Latin monogram only. |
| Layout | Max 1320px, fluid gutters; 22px mobile / 16px at 320px. Right-aligned editorial copy; no justified body text. |
| Optional dark state | Ink-green canvas, warm light text, pale teal actions. Reference-review default is light. |

```text
Desktop, physical left to right
[ language/theme       navigation          identity ]
[ architecture/expertise           RTL hero/actions ]
[ more about          biography          portrait slot ]
[ project + art       project + art      project + art ]

Mobile reading order
[ identity / controls / menu ]
[ hero / actions / architecture / expertise ]
[ bio / real portrait / disclosure ]
[ project ] [ project ] [ project ]
```

Critique: the warm base is deliberate because the supplied reference requires it. The architectural composition carries the visual emphasis. No counters, fake terminal, dashboard, fabricated proof or repetitive entrance effects are introduced. The gold rules and project textures remain subordinate to the Persian hierarchy. This proposes an A2 homepage treatment without rewriting A1's full design system.

### Content and interactions

Resume inspected directly by local PDF text extraction. Used themes: data-inquiry services, service integration, credit scoring, office automation, technical guidance and SQL Server teaching. No employer names, dates, experience counts, metrics or private contacts displayed. Real UTF-8 Persian copy corrects image-generated text errors; Latin technical names use bidi isolation.

Project controls open resume-derived summaries marked for review. The about disclosure expands career themes. Articles, resources, translations and contact controls show availability notices; no content or public contact channel is invented. Menu, theme and dialog behavior is local. No external calls or backend.

### Validation and handoff

- `node --check docs/previews/A2/preview.js`: passed.
- Local HTTP page/CSS/JS/SVG/font requests: HTTP 200.
- Static checks passed: Persian/RTL root, one H1, unique IDs, local anchors, ARIA targets, UTF-8 and linked files. Architectural SVG parses as XML.
- Calculated core light contrast: ink/canvas 14.69:1; secondary/canvas 5.45:1; gold/canvas 4.77:1; white/teal 9.44:1; secondary/surface 5.68:1. This is not a full accessibility audit.
- Responsive rules, focus styles and reduced motion are implemented. **Rendered desktop/mobile QA remains incomplete.** Browser discovery reported “The browser access host is unavailable.” Native Chrome fallback was stopped by the computer-use tool because it could not confidently determine the current browser URL to enforce policy. No further browser automation was attempted.
- Screenshots, rendered overflow, actual keyboard/focus, hover/dialog/theme behavior and accessibility/performance scores are not claimed. Optional dark CSS was added after static/HTTP checks and is not browser-verified.
- The artifact is ready for local manual review; visual matching and responsive acceptance remain unverified. No owner approval is inferred.

From the repository root: `python -m http.server 4173 --bind 127.0.0.1 --directory docs/previews/A2`, then open `http://127.0.0.1:4173/`. See `previews/A2/README.md` for review instructions. Await owner browser approval; do not start A3, B1 or backend.

## A3.1 — Articles and Case Study previews (in review)

Authorized deliverables: Articles listing/detail and Case Study detail only. Primary reference is actual A2 HTML/CSS, reused without homepage changes. PROJECT_PLAN.md and approved A1 decisions remain unchanged. A3.2, Resources/Admin and Phase B are outside this task.

Tokens: A2 ivory #F8F4EE, paper #FCF9F4, ink #182324, teal #164E4B, gold #896637; local Vazirmatn, SM branding, shared header/footer/buttons/gutters. Listing uses a featured split composition and editorial rows with search/topic/sort/load-more/empty states. Detail templates use a desktop contents rail and max 720px reading column; mobile contents are collapsible. Persian body 18px/2.15 (17px at 320px); selectable 15px LTR code scrolls locally and provides copy feedback. Conceptual diagrams include prose equivalents. Logical CSS supports future LTR; no translations are claimed.

All article examples, dates and reading times are labeled drafts/samples. Only the featured article has full detail; other drafts have expandable abstracts. Case-study role themes reuse approved plan/A2 material. Its educational diagram and candidate tradeoffs are not claims about private architecture. Actual project role scope, stack, outcomes and publication wording still require approval; no metrics, customer names or new achievements were invented. Contact CTA explains that no public contact channel is verified.

Deliverables: previews/A3.1/{articles.html,article.html,case-study.html,styles.css,preview.js,README.md,evidence/}. See README for local routes. Final headless Chrome QA covered all templates at 1440/768/390/320px, RTL, LTR code, overflow, interaction states and LTR layout smoke. Screenshots visually reviewed. No runtime/asset failures in final run. Framework build/lint do not apply to this buildless repository. Full accessibility, performance and cross-browser audits are not claimed. A3.1 stops In review for owner approval.

### A3.1-R editorial refinement — 2026-11-21

Owner requested refinement and has not approved A3.1. Shared editorial width/spacing/type tokens, 800px article reading column, desktop TOC and repositioned tablet/mobile TOC, compact listing and toolbar, and 1040px case-study grid with wider diagram and side-by-side decision sections are in `previews/A3.1/styles.css`. `case-study.html` adds explicitly unverified implementation and lessons sections. A2 and plan remain unchanged. Existing examples remain drafts.

Chrome checks passed for three templates at 1440, 1024, 768 and 390px: no page overflow, errors or failed assets; LTR 15px code, 18px desktop/17px mobile prose. Search, filters, loading more, empty state, menu, theme, modal, TOC, copy feedback, LTR smoke and reduced motion passed. Desktop/mobile screenshots and measured dimensions are in `previews/A3.1/evidence/A3.1-R/`. Framework build/lint not applicable; full accessibility and cross-browser audits not performed. Await owner review; A3.2 not started.

## A3.2 — Resource library and dynamic content administration (in review)

Owner provisionally accepted A3.1; minor typography/content-width concerns are deferred to frontend QA. A1/A2 remain approved. A3.2 supplies public resource listing/detail plus a productive content-admin preview, typed preliminary contracts and fixtures in `previews/A3.2/`. No production CMS or backend has been implemented.

Content is admin-managed and template-driven: articles, projects, resources, home/about sections, media and SEO must be editable without source changes. Support reviewed Persian, English and Turkish content with stable relationships, per-locale slugs, workflow states and timestamps. Require preview before publication. Published translated content uses SEO-friendly locale/slug routes with appropriate canonical/hreflang and redirects. Publishing/unpublishing/archive or content, slug, SEO and relevant media changes must revalidate affected pages, listings and metadata after successful writes. Media management and no hardcoded production content are requirements. Do not infer that static A2/A3.1 preview artifacts already implement these requirements. Detailed boundaries and local routes are in `previews/A3.2/README.md`; existing architecture and PROJECT_PLAN.md remain unchanged.

Visual pattern: Quiet Luxury public library uses editorial rows, search/category, file metadata and an unavailable-download panel. Admin uses compact workspace navigation, content tables, independent translation fields, preview and publishing controls; it shares brand color and type without decorative public styling. Content is illustrative and unapproved. Five views tested at 1440/1024/768/390/320; interactions and basic automated axe checks passed as detailed in README. Full accessibility and cross-browser audit remain future gates. Stop for owner approval; no Phase B.


---

## Current design authority — Owner-approved direction and remaining implementation UX (2026-11-21)

**Supersession note:** Sections above retain A1 and historical A2 proposals for provenance. The **reference-led Quiet Luxury A2 design**, not the rejected A/B concepts or the earlier slate/blue palette, is the current approved public design. A3.1 is provisionally accepted with readability fixes deferred to production QA; A3.2 admin/resources direction is approved. A3.3 remains in progress in the uploaded execution tracker: these are **requirements**, not claims of completed previews or owner approval. Do not undo the approved homepage or overwrite live A3.3 work.

### Visual and copy rules

- Public palette: canvas `#F8F4EE`, paper `#FCF9F4`, deep ink `#182324`, teal `#164E4B`, restrained gold `#896637`, warm rule `#DFD5C8`. Use the actual A2 tokens/assets as implementation source, not a second design system. Maintain functional high-contrast dark mode with verified combinations.
- Quiet Luxury = restrained detail, not microscopic type. At rendered viewport sizes, article text targets 17–18px with an appropriate ~1.8–1.9 Persian line height; code 14–15px, direction `ltr`; desktop reading column around 760–820px and case-study layout up to 1040px with diagram room. Use actual browser measurement instead of interpreting scaled tall screenshots as rendered font sizes. A responsive TOC belongs beside the desktop article, and collapses sensibly on narrow screens.
- Approved homepage has real photographic portrait with headroom and hands cropped out in About, dedicated architectural glass-panel `.NET` hero, editorial three-project presentation. Do not substitute fake author photos, fake metrics, generic SaaS hero cards or unrelated animations. Preserve artwork aspect ratio and integrate asset background with page canvas.
- Site copy is human, technically precise and sourced to approved public professional facts; never invent a customer, private architecture, result, or automatic translation. Where unapproved, use clearly labeled unpublished draft content only. Admin copy is functional and dense rather than decorative.
- Public `fa` is RTL, `en` and `tr` LTR; use logical CSS; language-aware fonts, dates, navigation and isolated inline technical/code terms. Empty/untranslated content does not silently appear in the wrong locale.

### Dynamic public content acceptance

- Public pages are generic templates consuming server-side content providers/typed contracts, not separate hand-coded content HTML. Articles, case studies and resources have stable IDs and per-locale slug/SEO relationships; Home/About can be edited as structured sections. The owner admin can add/edit/publish/unpublish without code edits or app rebuilds. Preview drafts are private and no-index; public pages reflect published content and invalidate the right caches after mutations.
- Article: title, summary, author, dates, tags/category, references, structured blocks/Markdown, syntax-highlighted C# with copy, diagrams/tables, related items, reading TOC, comment section.
- Case study: context, explicit verified role, constraints, diagrams/tradeoffs, public-safe evidence/outcomes, related articles, discussion section; wider layout than generic blog where needed.
- Resource: listing/filter/search plus detail, version, license/attribution, format, checksum if available, file status, secure download, related resources. File-type labels must never wrap awkwardly or become unreadable.

### Reader account pages and UX (mandatory MVP)

- Register: display name, unique username, email, password, clear validation and privacy/terms notices; optional phone only, never block registration on unavailable SMS. Send email verification; show a distinct unverified account state and safe resend action.
- Login with email **or** username and password, remember session safely, logout, password-change and forgot/reset password via verified email. Recovery flows have consistent generic responses, expiry/attempt limits and no email enumeration. SMS fallback is only shown when a verified number and configured provider support it. Google login is not an MVP dependency.
- Profile/preferences: edit display name/avatar and non-sensitive details, verified-contact status, communication preferences, session management and account removal with proper confirmation. When signed in, the comment composer never asks to re-enter name or email. Public reading always works without an account.
- Pages must have accessible form errors and states (idle, submitting, verify email, expired, rate limited, success without premature claims), keyboard flow, 320–1440px responsiveness, locale-aware messages.

### Comments and moderation UX (mandatory MVP)

- After each article/case-study: threaded comments and author/admin replies (max two levels); author display name/date, sort/pagination, pending moderation confirmation, empty/validation/error/loading states. Clear signed-out prompt to log in and return to the same content. No private email/phone on public pages.
- CAPTCHA occurs at each submit, including logged-in submissions; client cannot claim success until API confirms verification and pending moderation. The challenge must be accessible; if unavailable, show clear retry/support guidance. Do not silently bypass production protection.
- Admin comments queue: Pending/Approved/Rejected/Spam, source link, author, search/filter, one-click moderation with permission checks, bulk actions, admin replies and audit records. Dashboard shows actionable pending count. Never put moderation buttons in public pages.

### Notifications and consent UX

- Account/security transactional messages: verification, password recovery, relevant security changes. Reader reply and moderation updates use user-configurable email preferences. Marketing/newsletter subscription is explicit and independent, with double opt-in/unsubscribe. Provide a settings page and confirmation/error states.
- In-app center and verified-phone SMS can be added later; when providers are not configured, show honest unavailable or development-only states, never fake delivery claims.

### Production Admin UX

- Keep the A3.2 practical sidebar/dashboard/table/edit patterns. Add secured Readers (minimum account lookup/status without exposing secrets), Comments moderation and Notifications/Newsletter settings, and a structured multi-locale editor for Home/About, Projects, Articles and Resources.
- Provide actual editor save, preview, publish/unpublish and media/SEO workflows once the API exists, with unsaved-change/concurrency protection, authorization checks and audit. Preview/sample-only labels are not production functionality.

### Explicitly pending verification

- Final A3.3 screen previews and contract files must be reconciled against the real working tree before continued implementation; uploaded tracker lists A3.3 as `In progress`.
- Final owner approval for public-facing facts, professional project details, original translations, contact links and real marketing copy is separate from UI approval.
- Accessibility, Safari/cross-browser, multi-device and production performance scores are future verified release gates, not historical test passes.
