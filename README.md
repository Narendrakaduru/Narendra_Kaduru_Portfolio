# Narendra Kaduru - DevOps & Cloud Engineering Portfolio

Personal engineering portfolio for **Narendra Kaduru** (Senior Software Engineer - DevOps, Cloud & DevSecOps), built with React 19 and Vite and deployed on Netlify.

Live site: [https://narendra-kaduru.netlify.app/](https://narendra-kaduru.netlify.app/)

---

## Overview

Rather than a static resume grid, this portfolio presents DevOps delivery workflows through interactive client-side visualizations, editorial case studies, and a markdown-powered technical blog.

### Key Sections

- **Hero & release pipeline** (`src/components/Hero/`) - portrait lockup and an interactive SVG delivery trace with pause/restart controls.
- **Engineering philosophy** (`src/components/Philosophy/`) - signal rail, editorial reveals, and tailored SVG diagrams.
- **CI/CD simulator** (`src/components/Engineering/CicdSimulator.jsx`) - inspectable pipeline stages, simulated Jenkins logs, and failure injection.
- **DevSecOps gate** (`src/components/Engineering/DevSecOpsGate.jsx`) - SAST, SCA, dependency scanning, and quality-gate behaviour.
- **Kubernetes cluster** (`src/components/Engineering/KubernetesCluster.jsx`) - topology, HPA scaling, rolling updates, pod recovery, and a simulated terminal.
- **GitOps workflow** (`src/components/Engineering/GitOpsWorkflow.jsx`) - drift detection, Helm values diff, and Argo CD reconciliation.
- **Infrastructure automation** (`src/components/Engineering/InfraAutomation.jsx`) - Jenkins + Ansible execution across target nodes.
- **Observability** (`src/components/Engineering/ObservabilitySection.jsx`) - simulated Prometheus/Grafana telemetry with scenario controls.
- **Experience, ecosystem, and projects** - career timeline, interactive technology graph, and engineering case studies.
- **Technical blog** (`src/components/Blog/`, `public/blogs/`) - searchable markdown journal at `/blogs` and `/blog/:id`, with syntax highlighting, copy-to-clipboard, and sharing.
- **Consent-gated visit statistics** - the "Visit statistics" card controls both Google Analytics 4 and a first-party visit log written to a private Google Sheet through a Netlify Function.
- **Privacy policy** (`src/components/Privacy/`, `src/content/privacy.js`) - original policy at `/privacy/`, linked from the consent card and the footer.
- **Contact** (`src/components/Contact/`) - direct channels and an EmailJS contact form with spam checks.

---

## Tech Stack

- **Core:** React 19, Vite 7, React Router DOM 7, `react-router-hash-link`
- **Motion & Icons:** Motion (`motion/react`), GSAP (`ScrollTrigger`), Lucide React
- **Blog & Markdown:** `react-markdown`, `remark-gfm`, `react-syntax-highlighter`
- **SEO, Analytics & Contact:** `@dr.pogodin/react-helmet`, consent-gated Google Analytics (`gtag.js`), Netlify Functions v2 with `node:crypto` and the Google Sheets REST API, `emailjs-com`
- **Hosting:** Netlify (static + one function), optional non-root Nginx container for static-only self-hosting

Bootstrap CSS/JS and Popper are no longer imported. The repository still lists Bootstrap, Bootstrap Icons, and Popper in `package.json`; only the Bootstrap Icons font is used, for the brand glyphs in the article share bar. Removing the unused packages is a separate dependency-cleanup change.

---

## Project Structure

```text
my-portfolio/
├── public/
│   ├── blogs/                 # Markdown articles and cover images
│   ├── resume/                # Downloadable resume
│   ├── favicon.svg
│   └── preview.png            # 1200x630 social preview image
├── netlify/
│   └── functions/visit.mjs    # POST /api/visit: server-side IP/geo -> Google Sheets
├── scripts/
│   ├── generate-blog-pages.mjs # Static blog/privacy pages, 404, robots, sitemap
│   └── verify-blogs.mjs       # Metadata and blog asset integrity check
├── src/
│   ├── components/            # Blog, Contact, Ecosystem, Engineering, Hero, Privacy, ...
│   ├── config/site.js         # Canonical site URL, meta, analytics/EmailJS IDs
│   ├── content/privacy.js     # Privacy policy markdown and metadata
│   ├── design/designDNA.js    # Shared visual and motion tokens
│   ├── hooks/usePageTracking.js
│   ├── lib/analytics.js       # Consent storage, GA loader, page_view + visit logging
│   ├── utils/                 # Clipboard and date helpers
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/                     # Vitest unit/component + Playwright E2E suites
├── index.html
├── netlify.toml
├── nginx.conf
├── Dockerfile
├── .env.example               # Names of the visit-log environment variables
├── package.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites

- Node.js 22+ and npm

### Installation

```bash
npm ci
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run lint` | Run ESLint across the repository |
| `npm run verify:blogs` | Validate post metadata and markdown/image assets |
| `npm run build` | Build `dist/`, then generate static blog pages, `404.html`, `robots.txt`, `sitemap.xml`, and `_redirects` |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run the Vitest unit/component suite |
| `npm run test:unit` | Run Vitest once (CI mode) |
| `npm run test:unit:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run the Playwright E2E suite against the production preview |
| `npm run test:e2e:report` | Open the last Playwright HTML report |
| `npm run test:a11y` | Run only the Playwright accessibility suite |
| `npm run test:lighthouse` | Run Lighthouse CI against the built site |

---

## Testing

The QA framework is split into fast unit tests and production-build browser tests. Nothing is hardcoded: navigation targets are read from the DOM, blog routes come from `src/components/Blog/posts.js`, and section IDs come from the links themselves.

| Layer | Tool | Location |
| --- | --- | --- |
| Unit & component | Vitest + React Testing Library + jest-dom (jsdom) | `tests/unit/` |
| E2E, routing, responsive | Playwright | `tests/e2e/` |
| Accessibility | axe-core via `@axe-core/playwright` | `tests/e2e/accessibility.spec.js` |
| Performance/SEO audit | Lighthouse CI | `lighthouserc.json` |
| Shared fixtures | Post registry + helpers | `tests/fixtures/` |

- `blog-seo.spec.js` and `social-sharing.spec.js` load pages with **JavaScript disabled**, so they validate what crawlers actually receive in the initial HTML response.
- `vite.config.js` carries the Vitest configuration; `playwright.config.js` starts `npm run preview` on port 4173 automatically.
- E2E tests run against `dist/`, so run `npm run build` first (Playwright reuses an existing preview server locally).
- Reports: `playwright-report/` (HTML), `test-results/` (JUnit, screenshots and traces on failure), `reports/lighthouse/` (Lighthouse HTML/JSON).

---

## SEO, 404s, and Analytics

- The build emits a static HTML shell for `/blogs`, `/privacy/`, and every `/blog/:slug`, so crawlers receive page-specific title, canonical, Open Graph, and Twitter metadata before React hydrates. The privacy page also prerenders its full policy text.
- Unknown routes return `dist/404.html` with a real 404 status on Netlify and Nginx. There is intentionally no SPA `/* -> /index.html 200` catch-all.
- `robots.txt` and `sitemap.xml` include the home page, journal, privacy policy, and every article; `sitemap.xml` is generated from `src/components/Blog/posts.js` and the privacy constants.
- Markdown sources are served with `X-Robots-Tag: noindex, nofollow`.
- Nothing is sent to Google Analytics or `/api/visit` until the visitor clicks **Allow** on the "Visit statistics" card. Before a choice is made, no GA script is loaded and the gtag stub is not created. Declining or withdrawing sets `window["ga-disable-G-ZJ4CDK2YX9"] = true`.
- Consent is stored in `localStorage` as `nk-analytics-consent` (`"granted"` or `"denied"`). The card links to `/privacy/` for details, and the footer exposes both **Privacy** and **Cookie settings**. Reopening **Cookie settings** clears the stored choice, disables GA, deletes this site's `_ga` / `_ga_*` cookies, and shows the card again.
- After consent, route changes send one GA4 `page_view` and at most one same-origin `POST /api/visit` per path. Query strings stay out of the first-party log, and duplicate paths are skipped.
- GA is configured with `send_page_view: false`, `allow_google_signals: false`, and `allow_ad_personalization_signals: false`.
- The consent card and the footer are styled for keyboard focus; the privacy policy covers hosting logs, both analytics services, cookies/localStorage, contact email, retention, and user rights.

### First-party visit log setup (Netlify)

`netlify/functions/visit.mjs` is a Netlify Functions v2 handler exposed at `/api/visit` through `config.path`. It accepts only `POST`, checks same-origin requests, validates a small JSON body, skips bots and honeypot submissions, rate-limits by IP (`20` requests per `60` seconds), and reads the visitor IP and approximate geo data from Netlify (`context.ip`, `context.geo`) rather than trusting the client body. It signs a Google service-account JWT with `node:crypto`, caches the access token per warm instance, and appends one row with the Sheets API using `valueInputOption=RAW` and `insertDataOption=INSERT_ROWS`.

To enable it on the live site:

1. In Google Cloud, create (or pick) a project and enable the **Google Sheets API**.
2. Create a **service account** and download one JSON key for it. The key is a secret; never commit it.
3. Create a spreadsheet in Narendra's Google Drive, add a tab named `Visits` (or set `GOOGLE_SHEETS_TAB`), and add this header row in `A1`:

   `Timestamp (IST) | Page | Referrer | IP Address | Country | Region | City | Browser | OS | Device | Browser Language | Browser Timezone | Geo Timezone | User Agent`

   Timestamps are written in India Standard Time as `YYYY-MM-DD HH:MM:SS IST`.

4. Share the spreadsheet with the service account email as **Editor** and copy the spreadsheet ID from its URL.
5. In Netlify: **Site configuration -> Environment variables**, set:

   | Variable | Required | Value |
   | --- | --- | --- |
   | `GOOGLE_SHEETS_SPREADSHEET_ID` | Yes | ID from the spreadsheet URL |
   | `GOOGLE_SHEETS_TAB` | No | Tab name, defaults to `Visits` |
   | `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Yes | `...@....iam.gserviceaccount.com` from the JSON key |
   | `GOOGLE_PRIVATE_KEY` | Yes | `private_key` from the JSON key; literal `\n` escapes are accepted |

6. Redeploy. Netlify provides `URL` / `DEPLOY_PRIME_URL` automatically for origin checks.

For local function testing, copy `.env.example` to `.env`, fill in the values, and run the site with Netlify CLI (`npx netlify dev`) so `/api/visit` is served. Plain `npm run dev` serves only the frontend; the visit POST fails silently and does not affect page rendering. If the variables are missing, the function responds with `503 not_configured` and logs one warning per warm instance.

The Docker/Nginx image is static-only: GA works there, but `/api/visit` has no function host, so first-party visit logging is unavailable unless the site is served through Netlify. See `src/content/privacy.js` for the visitor-facing policy and update its "Last updated" date whenever behaviour or providers change.

---

## Deployment

### Netlify

Configured by `netlify.toml`.

- **Build command:** `npm ci && npm run verify:blogs && npm run build`
- **Publish directory:** `dist`
- **Functions:** `netlify/functions/visit.mjs` (`config.path = /api/visit`), with the Google Sheets environment variables above
- **Security headers:** CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, Referrer Policy, Permissions Policy
- **Caching:** immutable for `/assets/*`, revalidation for HTML, one hour for markdown sources
- **Node version:** 22

### Docker / Nginx

```bash
docker build -t narendra-portfolio .
docker run --rm -p 8080:8080 narendra-portfolio
```

The runtime image uses `nginx/nginx-unprivileged`, listens on port `8080`, serves only pre-generated static routes, returns a real 404 for unknown paths, and includes a container health check.

---

## CI

Six workflows make up the pipeline:

- **`ci.yml`** (pull requests, pushes to `main`, manual dispatch) - the required gate. It calls the reusable test pipeline, builds and smoke-tests the Docker image, and ends with a single **CI Gate** job that branch protection can require.
- **`test.yml`** - reusable (`workflow_call`) and manually dispatchable. Runs ESLint, blog integrity, Vitest, then the production build, Playwright (navigation, all articles, initial-HTML SEO, social metadata, responsive, axe accessibility) and Lighthouse CI. Uploads the Playwright HTML report, Lighthouse reports, and traces/screenshots on failure.
- **`deploy.yml`** (after CI succeeds on `main`, manual dispatch from `main`) - triggers the Netlify build hook only when the tested commit is still the tip of `main`; Netlify's own Git-triggered builds are skipped by `netlify.toml`.
- **`security.yml`** (pushes, PRs, weekly schedule) - CodeQL SAST, dependency review on pull requests, `npm audit` for high/critical production advisories, and a Trivy filesystem scan whose SARIF results are uploaded to the Security tab while still failing the job on HIGH/CRITICAL.
- **`release-package.yml`** (version tags and manual dispatch) - runs the full test suite as a release gate, builds the archives and checksums, builds, smoke-tests and scans the container image *before* pushing it to GHCR, publishes it with build provenance and SBOM attestations, then creates the GitHub Release with the image digest. Only the highest version keeps the `latest` image tag.
- **`profile-readme.yml`** (after CI succeeds on `main`) - refreshes the "Latest Writing" section of the GitHub profile README.

`.github/dependabot.yml` keeps npm packages, GitHub Actions and the Docker base image current on a weekly schedule. Dependency advisories in `prismjs`/`refractor` remain a documented follow-up until `react-syntax-highlighter` can be upgraded.
