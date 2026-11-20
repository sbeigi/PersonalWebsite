# MASTER EXECUTION PLAN — Personal Branding & Developer Knowledge Platform

## 1. Role and Mission

Act as a coordinated senior engineering team consisting of:

- Principal Software Architect
- Senior Frontend Engineer
- Senior ASP.NET Core Backend Engineer
- UI/UX and Design Systems Specialist
- Technical SEO and AI Search Specialist
- Content Strategist for Developer Personal Branding
- Application Security Engineer
- QA and Performance Engineer

Your mission is to plan, design, build, test, and prepare for deployment a premium multilingual personal-branding and technical knowledge platform for **Siavash MohammadBeigi**.

This is not a generic portfolio template, landing page, or visual demo.

The platform must establish long-term professional authority, demonstrate genuine technical experience, attract international career opportunities, and publish high-quality engineering knowledge.

Use the installed skills from:

https://github.com/ElVaddy-lab/frontend-codex-skills

Read the relevant SKILL.md files before applying each skill. Follow their actual instructions. Do not merely mention skill names.

## 2. Professional Identity and Resume

Primary identity:

Name: Siavash MohammadBeigi

Professional positioning:

**Senior .NET Backend Engineer | Software Architect | Technical Leader**

Primary specialties:

- C# and ASP.NET Core
- Software Architecture
- Distributed Systems
- Microservices and Modular Monoliths
- Domain-Driven Design and CQRS
- RESTful API Design
- Database Architecture
- High-throughput Backend Systems
- Messaging and Event-Driven Architecture
- Performance Engineering
- Technical Leadership

Supporting technologies include PostgreSQL, SQL Server, MongoDB, Redis, Kafka, RabbitMQ, Docker, EF Core and observability tooling.

Use the provided resume files as primary factual sources.

Extract a structured professional profile from the resume, including:

- Career timeline
- Organizations and roles
- Technical achievements
- Leadership experience
- Education
- Teaching experience
- Skills and specialties
- Publicly shareable case studies

The Persian resume contains more recent career information than the older English resume. Treat conflicting dates, experience lengths, skill levels, and metrics as items requiring verification.

Never invent employment history, project achievements, certifications, client endorsements, or performance statistics.

Do not automatically publish personal phone numbers, age, marital status, private email addresses, confidential banking information, internal architectures, or proprietary project data.

Create a content verification checklist before publication.

## 3. Strategic Goals

The website must achieve the following:

1. Establish a credible and memorable professional identity.
2. Attract senior engineering, architecture, technical leadership and consulting opportunities.
3. Present real engineering experience through case studies.
4. Build organic search traffic through high-quality technical content.
5. Provide a useful resource library for developers.
6. Build an owned newsletter audience.
7. Encourage professional networking through LinkedIn and other approved profiles.
8. Enable the owner to manage the platform without editing source code.
9. Support future modular capabilities without major rewrites.

Target audiences:

- Software engineers
- Senior backend developers
- Software architects
- CTOs and engineering managers
- Technical recruiters
- Technology companies
- Technical communities
- Consulting prospects

## 4. Brand and Visual Identity

Create a distinctive, high-quality personal website.

The design should express:

- Technical expertise
- Architectural thinking
- Trustworthiness
- Precision
- Modern engineering culture
- Leadership and professionalism

Preferred visual approach:

- Premium developer-oriented editorial design
- Strong, readable typography
- Restrained dark/light themes
- Neutral charcoal and off-white foundation
- One refined technical accent color
- Subtle grid and code-inspired design elements
- High-quality diagrams and technical illustrations
- Carefully controlled motion and micro-interactions
- Clean whitespace and clear visual hierarchy

Avoid:

- Generic AI-generated portfolio appearance
- Excessive gradients and glowing backgrounds
- Decorative 3D elements without purpose
- Gratuitous scroll animations
- Fake terminal activity
- Skill percentage bars
- Stock portraits presented as the website owner's photo
- Fabricated social proof
- Overly complex navigation

Use design trends only when they improve clarity, usability, brand recognition, or engagement.

Mandatory requirements:

- Excellent mobile experience
- Accessible navigation
- Keyboard-friendly interaction
- Support for reduced motion
- Correct Persian RTL rendering
- Correct English and Turkish LTR rendering
- Dark and light modes
- Consistent spacing, typography and components

Use `web-ui-designer` to establish the design brief and design system.

Create realistic desktop and mobile previews for key pages before implementation.

## 5. Website Information Architecture

### 5.1 Homepage

Include:

- Clear professional headline
- Concise value proposition
- Primary CTA: Explore My Work
- Secondary CTA: Read Technical Articles
- Professional photograph placeholder
- Verified career highlights
- Selected projects and case studies
- Areas of expertise
- Featured technical articles
- Newsletter subscription section
- LinkedIn and GitHub links
- Contact CTA

The first viewport should immediately communicate who the owner is, what he specializes in, and why his experience matters.

### 5.2 About and Career

Include:

- Professional biography
- Career timeline
- Leadership responsibilities
- Technical specialties
- Education
- Teaching experience
- Engineering principles and philosophy
- Downloadable public CV
- Contact and collaboration CTA

Offer localized CV downloads only when the corresponding verified files exist.

### 5.3 Projects and Case Studies

Each case study should support:

- Project title
- Short summary
- Business or technical context
- Problem statement
- Scope of personal responsibility
- Architecture overview
- Technology stack
- Engineering tradeoffs
- Technical challenges
- Solutions and decisions
- Results and verified metrics
- Diagrams
- Related articles
- Public repository or demo, if available

Use anonymized descriptions where confidentiality applies.

Never expose internal company documents, API credentials, infrastructure addresses, customer records, or proprietary source code.

### 5.4 Technical Blog

Build a full technical publishing experience.

Required functionality:

- Article listing and detail pages
- Categories and tags
- Search and filtering
- Article series
- Draft and published states
- Scheduled publication
- Markdown/MDX content support
- Syntax-highlighted code blocks
- Code copy buttons
- Mermaid diagram support
- Automatic table of contents
- Reading time
- Related articles
- Author information
- Publication and modification dates
- Social sharing
- RSS feed
- Canonical URL management
- Localized metadata
- Responsive article typography

Suggested content pillars:

1. Advanced .NET and C#
2. Architecture and DDD
3. Distributed Systems and Messaging
4. Database Design and Performance
5. System Design and Scalability
6. Engineering Leadership
7. DevOps and Observability

Articles must provide original technical value: actual code, engineering decisions, benchmarks, architectural comparisons, failure modes, or lessons learned.

### 5.5 Developer Resource Library

Create a searchable resource repository for:

- Reusable code snippets
- Sample projects
- Architecture templates
- Reference implementations
- JSON and CSV sample datasets
- Checklists
- Cheat sheets
- PDF technical guides
- Docker Compose examples
- Developer utilities

Each resource should contain:

- Title and description
- Category and tags
- Supported file formats
- Version
- Last updated date
- License and attribution
- File size
- Optional checksum
- Download action
- Related articles

Implement secure file storage, safe downloads, authorization for administrative uploads, file-type validation and download analytics.

Do not allow arbitrary executable uploads or public file execution.

Avoid redistributing third-party copyrighted or confidential materials without authorization.

### 5.6 Newsletter

Implement:

- Subscription form
- Email validation
- Double opt-in
- Confirmation workflow
- Unsubscribe workflow
- Subscription preferences
- Consent records
- Email templates
- Administrative subscriber management
- Campaign drafts
- Optional scheduled campaigns
- Delivery and failure tracking where supported

Use a provider abstraction rather than tightly coupling the application to one email service.

Follow applicable email privacy, consent and anti-spam requirements.

### 5.7 Contact and Opportunities

Build a secure contact experience supporting:

- General professional messages
- Consulting inquiries
- Collaboration proposals
- Recruitment inquiries

Include spam protection, rate limiting, input validation, and privacy-aware storage.

Do not expose personal contact information without explicit approval.

## 6. Multilingual Architecture

The platform must support:

- Persian: `fa` — RTL
- English: `en` — LTR
- Turkish: `tr` — LTR

Use dedicated localized URL paths:

- `/en`
- `/fa`
- `/tr`

And corresponding localized content paths, such as:

- `/en/articles/...`
- `/fa/articles/...`
- `/tr/articles/...`

Requirements:

- Locale-aware routing
- Localized page titles and descriptions
- Localized article content
- Localized project descriptions
- Proper `lang` and `dir` attributes
- Locale-specific typography
- Language switcher
- Reciprocal hreflang links
- Language-specific sitemaps or equivalent annotations
- Appropriate canonical URLs
- Optional `x-default`
- Translation status in the admin panel

Do not generate empty or fake translated articles.

If a translation does not exist, apply an explicit fallback policy without producing misleading indexable URLs.

Every published localized page must be independently usable.

Store translations as separate localized content entities with a common content identity.

## 7. Admin Dashboard and Content Management

Build a secure owner-only administration area under `/admin`.

Modules:

- Dashboard overview
- Profile and career management
- Article management
- Project management
- Resource management
- Translation management
- Media library
- Newsletter subscribers
- Newsletter campaigns
- Contact inbox
- SEO metadata management
- LinkedIn integration settings
- Publishing queue
- Analytics overview
- Site settings
- Audit logs

Editorial workflow:

Draft → Review → Scheduled → Published → Archived

Include:

- Autosave where appropriate
- Preview before publication
- Revision history
- Content validation
- Localized content completeness
- Media upload management
- Safe deletion and restoration
- Administrative activity logging

All administrative endpoints must enforce server-side authorization.

Use MFA, secure sessions, CSRF protection where appropriate, rate limiting and strong input validation.

Prevent stored XSS through Markdown/MDX rendering and media handling.

Disable indexing of administrative and private areas.

## 8. LinkedIn Integration Strategy

Implement LinkedIn connectivity incrementally.

### Level 1 — Mandatory

- Verified LinkedIn profile link
- Share article to LinkedIn action
- Open Graph previews
- Professional identity linking
- `sameAs` structured data when applicable

### Level 2 — Conditional on API Access

- LinkedIn OAuth connection
- Authorized article publishing
- Manual approval before posting
- Publishing status
- Retry with exponential backoff
- Duplicate-post prevention
- Secure token management

### Level 3 — Optional

- Supported analytics synchronization
- Scheduled publication where permitted
- Additional social distribution integrations

Use official LinkedIn APIs only.

Verify current scopes, approved products, quotas and restrictions.

Never scrape LinkedIn profiles or build integrations based on undocumented endpoints.

If API permissions are unavailable, deliver working Level 1 capabilities and a clearly documented Level 2 integration boundary.

## 9. Technical Architecture

Recommended stack:

Frontend:
- Next.js App Router
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui
- Accessible headless components
- Server Components by default
- Client Components only where needed

Backend:
- ASP.NET Core 10
- C#
- EF Core
- PostgreSQL
- Modular Monolith
- Explicit application/service boundaries
- REST APIs with OpenAPI documentation

Infrastructure:
- Docker Compose
- S3-compatible storage
- Configurable SMTP/email provider
- GitHub Actions or equivalent CI/CD
- Environment-specific configuration
- Structured logging
- Health checks

Architecture requirements:

- Clear separation of business and presentation logic
- Feature-based modularity
- Dependency inversion where valuable
- Maintainable service boundaries
- Domain and integration tests
- No premature microservices
- No unnecessary infrastructure dependencies
- Consistent error responses
- Safe database migrations
- Observability and operational diagnostics
- Secure handling of secrets

Suggested backend modules:

- Identity
- Profile
- Content
- Portfolio
- Resources
- Newsletter
- Contacts
- Social Integrations
- Analytics
- SEO
- Media

Use simple, well-defined interfaces between modules.

Write architecture decisions as ADRs.

## 10. Data Model

Design entities and relationships for:

- AdminUser
- ProfessionalProfile
- CareerExperience
- Skill
- Project
- ProjectTranslation
- Article
- ArticleTranslation
- Category
- Tag
- ArticleRevision
- MediaAsset
- Resource
- ResourceTranslation
- ResourceVersion
- NewsletterSubscriber
- SubscriptionConsent
- NewsletterCampaign
- ContactMessage
- SocialAccount
- SocialPublishJob
- SeoMetadata
- AuditLog

Include appropriate indexes, unique constraints, relationships, timestamps, publication states and audit fields.

Design the schema for multilingual content without duplicating unrelated records.

Use consistent date storage and UTC timestamps.

## 11. SEO and AI Search Requirements

SEO is a release-blocking quality requirement.

Use current official Google Search Central documentation as the primary source of truth.

### Technical SEO

Implement:

- Server-rendered or statically generated public content
- Semantic HTML
- Stable crawlable URLs
- Unique titles and meta descriptions
- Canonical tags
- hreflang annotations
- XML sitemaps
- robots.txt
- Correct index/noindex policies
- Proper redirect behavior
- No broken internal links
- Breadcrumb navigation
- Descriptive link text
- Open Graph and social metadata
- Image optimization
- Structured data
- Crawlable article bodies
- Correct HTTP response codes
- Search Console readiness
- Bing Webmaster Tools readiness

### Structured Data

Implement valid context-specific Schema.org markup when applicable:

- Person
- ProfilePage where appropriate
- Article/BlogPosting
- BreadcrumbList
- WebSite
- CreativeWork/SoftwareSourceCode where appropriate

The structured data must reflect real visible content.

Do not use irrelevant schema types or invent ratings.

### Content SEO

Create a content architecture based on:

- Original engineering experience
- Demonstrated expertise
- First-hand case studies
- Clear explanations
- Code examples
- Architecture diagrams
- Source citations where necessary
- Consistent author attribution
- Relevant internal linking
- Meaningful content updates

Use topic clusters and pillar pages.

Example clusters:

- ASP.NET Core performance
- EF Core optimization
- PostgreSQL and database performance
- Kafka and RabbitMQ
- Microservices design patterns
- DDD and CQRS
- Distributed system reliability
- Software architecture tradeoffs

### AI Search Visibility

Optimize content for machine-readable and human-readable clarity.

Prioritize:

- Publicly accessible technical content
- Descriptive headings
- Clear answers to engineering questions
- Context-rich examples
- Original research and benchmarks
- Consistent author identity
- Accurate structured data
- Authoritative supporting references
- Clear citations and attribution
- Well-organized technical documentation

Do not assume that `llms.txt`, AI-specific metadata, or synthetic answer blocks improve Google rankings.

Treat optional AI-specific formats as experiments rather than ranking requirements.

Never guarantee indexing, AI citations, or search rankings.

## 12. Performance and Accessibility

Set these engineering release targets:

- Lighthouse Performance: 90+ for representative public pages
- Lighthouse Accessibility: 95+
- Lighthouse SEO: 95+
- LCP: ≤ 2.5 seconds
- INP: ≤ 200 milliseconds
- CLS: ≤ 0.1

Measure Core Web Vitals at the 75th percentile once field traffic exists.

Test mobile and desktop separately.

Support WCAG 2.2 AA as the accessibility target.

Verify:

- Keyboard navigation
- Focus visibility
- Screen-reader semantics
- Accessible forms
- Correct contrast
- Reduced-motion preferences
- RTL layout
- Responsive typography
- Efficient image and font loading
- JavaScript bundle budgets

Treat Lighthouse scores as diagnostic targets, not proof of search ranking or real-user performance.

## 13. Testing and Security

Implement:

- Unit tests for business rules
- Integration tests for API and database interactions
- E2E tests for important user journeys
- Authentication and authorization tests
- Translation and locale-routing tests
- SEO metadata tests
- Sitemap and hreflang consistency checks
- Newsletter consent and unsubscribe tests
- File upload security tests
- Contact form validation tests
- Security header checks
- Responsive and accessibility tests

Use appropriate frontend audit skills after implementation.

Document any unverified behavior or test limitations.

No fake passing tests or fabricated Lighthouse scores.

## 14. Execution Phases

### Phase 0 — Discovery and PRD

Create:

- `docs/PRD.md`
- `docs/BRAND-STRATEGY.md`
- `docs/CONTENT-INVENTORY.md`
- `docs/REQUIREMENTS-MATRIX.md`
- `docs/ROADMAP.md`
- `docs/OPEN-DECISIONS.md`

Extract verified resume information.

Identify missing brand assets, images, URLs and publication permissions.

Prioritize MVP, V1 and later features.

### Phase 1 — UX and Design

Use `web-ui-designer` and, when useful, `website-master-prompts`.

Create:

- `docs/UX-STRATEGY.md`
- `docs/SITEMAP.md`
- `docs/DESIGN-SYSTEM.md`
- `docs/PAGE-SPECS.md`

Prepare responsive design previews for:

- Homepage
- About
- Article listing
- Article detail
- Project case study
- Resource library
- Admin dashboard

Present these designs for approval before starting full implementation.

### Phase 2 — Technical Architecture

Use `frontend-design-planner` and `frontend-code-architecture`.

Create:

- `docs/ARCHITECTURE.md`
- `docs/DATA-MODEL.md`
- `docs/API-CONTRACTS.md`
- `docs/SECURITY.md`
- `docs/SEO-STRATEGY.md`
- `docs/ADR/`

Document architectural tradeoffs and major dependencies.

### Phase 3 — Foundation

Implement:

- Repository structure
- Frontend application
- Backend application
- PostgreSQL
- Docker Compose
- Authentication
- Localization foundation
- Shared configuration
- Structured logging
- Initial CI pipeline

### Phase 4 — Public Website

Implement and test:

- Home
- About
- Career
- Projects
- Articles
- Resource Library
- Contact

### Phase 5 — CMS and Publishing

Implement:

- Admin authentication
- Content CRUD
- Translation workflows
- Media management
- Publication scheduling
- Content preview
- SEO field editing

### Phase 6 — Newsletter and LinkedIn

Implement newsletter and approved LinkedIn integration levels.

Keep external integrations modular and replaceable.

### Phase 7 — SEO, Performance and Accessibility

Perform technical SEO validation.

Use:

- `frontend-performance-audit`
- `frontend-accessibility-audit`
- `frontend-qa-orchestrator`

Fix release-blocking findings.

### Phase 8 — Acceptance and Deployment

Use `frontend-acceptance-review`.

Produce:

- Requirements compliance matrix
- Test evidence
- Performance results
- Deployment instructions
- Environment variable template
- Backup and restore plan
- Operational runbook
- Known limitations
- Release readiness report

## 15. Working Rules for Codex

- Inspect the existing repository before modifying it.
- Read the relevant installed skill instructions.
- Do not run unrelated tools.
- Avoid unnecessary dependencies.
- Prefer documented, stable APIs.
- Respect the existing project conventions.
- Keep changes small, cohesive and testable.
- Write meaningful tests.
- Never embed real credentials.
- Never silently fabricate content.
- Do not publish confidential resume details.
- Clearly label assumptions.
- Use actual verification results.
- Avoid claiming completion without evidence.
- Maintain the requirements matrix as implementation progresses.
- Update ADRs when major technical decisions change.
- Do not build the entire platform in one uncontrolled pass.

Provide all explanations, reports, architectural decisions and milestone summaries in **Persian**, while keeping source code identifiers and technical documentation paths in English.

## 16. Immediate Task

**Begin with Phase 0 and Phase 1 only.**

First inspect the installed frontend skills and available resume/project files.

Then produce the PRD, professional brand strategy, information architecture, content plan, visual direction, design tokens, page specifications and responsive visual previews.

Do not generate production application code yet.

The first deliverable must be a coherent design and product blueprint that can be reviewed before implementation.

After completion, report:

- Created files
- Decisions made
- Assumptions
- Missing inputs
- Selected design direction
- Acceptance criteria
- Recommended next Codex task

Keep the result implementation-oriented, concise enough to maintain, and suitable for a real production project.