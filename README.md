# Narendra Kaduru — DevOps & Cloud Engineering Portfolio

Personal engineering portfolio for **Narendra Kaduru** (Senior Software Engineer · DevOps, Cloud & DevSecOps), built with React 19 and Vite and deployed on Netlify.

Live Site: [https://narendra-kaduru.netlify.app/](https://narendra-kaduru.netlify.app/)

---

## Overview

Rather than a static resume grid, this portfolio showcases DevOps delivery workflows through interactive client-side visualizations, editorial case studies, and a markdown-powered technical blog.

### Key Sections & Features

- **Hero & Release Pipeline Visualization** (`src/components/Hero/`) — Portrait lockup paired with an interactive SVG delivery trace (`Developer → GitHub → Jenkins → Build → SonarQube → Security Scan → Docker → Helm → Argo CD → Kubernetes → Production`) with pause/restart controls.
- **Engineering Philosophy** (`src/components/Philosophy/`) — Horizontal signal rail, masked typography reveals, and tailored SVG diagrams illustrating core DevOps principles.
- **CI/CD Pipeline Simulator** (`src/components/Engineering/CicdSimulator.jsx`) — Interactive 10-stage client-side pipeline demo with stage inspection, simulated Jenkins logs, and failure-injection toggle.
- **DevSecOps Gate** (`src/components/Engineering/DevSecOpsGate.jsx`) — Interactive security gate demonstrating SAST, SCA, dependency scanning, and quality gate blocking vs. approval (`SonarQube`, `Fortify`, `Black Duck`).
- **Kubernetes Cluster Visualizer** (`src/components/Engineering/KubernetesCluster.jsx`) — Interactive 3-node cluster topology supporting HPA scale-up, rolling updates, pod crash/self-heal simulation, and a simulated `kubectl` / `helm` terminal.
- **GitOps Workflow** (`src/components/Engineering/GitOpsWorkflow.jsx`) — Simulated drift detection, Helm values diff, and Argo CD reconciliation flow.
- **Infrastructure Automation** (`src/components/Engineering/InfraAutomation.jsx`) — Jenkins + Ansible playbook execution visualization across target nodes with simulated playbook logs.
- **Monitoring & Observability** (`src/components/Engineering/ObservabilitySection.jsx`) — Animated SVG telemetry waveforms (simulated demo data) representing Prometheus, Grafana, and Node Exporter metrics.
- **Experience & Contributions** (`src/components/Experience/`) — Career timeline (VisionsDream Cloud, Hyderabad, Bangalore), production delivery contributions, and academic background.
- **Technical Ecosystem** (`src/components/Ecosystem/`) — Interactive domain-connected SVG graph covering CI/CD, VCS, configuration management, containers, orchestration, GitOps, DevSecOps, monitoring, cloud, databases, and scripting.
- **Engineering Case Studies** (`src/components/Projects/`) — Detailed project breakdowns with problem statements, workflows, CLI examples, live site links, and GitHub repositories.
- **Technical Blog** (`src/components/Blog/`, `public/blogs/`) — Searchable, filterable markdown engineering journal at `/blogs` and `/blog/:id` with syntax-highlighted copyable code blocks.
- **Contact & Footer** (`src/components/Contact/`, `src/components/Footer/`) — Direct contact channels, EmailJS contact form, and animated `git status` terminal block.

---

## Tech Stack

- **Core:** React 19, Vite 7, React Router DOM 7, `react-router-hash-link`
- **Motion & Icons:** Motion (`motion/react`), GSAP (`ScrollTrigger`), Lucide React, inline SVG brand icons
- **Blog & Markdown:** `react-markdown`, `remark-gfm`, `react-syntax-highlighter` (PrismLight)
- **SEO, Analytics & Contact:** `@dr.pogodin/react-helmet`, Google Analytics (`gtag.js`), `@emailjs/browser`

---

## Project Structure

```text
my-portfolio/
├── public/
│   ├── _redirects           # Netlify SPA fallback routing
│   ├── 404.html             # Static not-found fallback
│   ├── favicon.svg          # Custom NK SVG favicon
│   ├── blogs/               # Markdown articles & WebP images
│   └── resume/              # Downloadable resume (.docx)
├── scripts/                 # Blog verification + static page/sitemap generation
├── src/
│   ├── assets/              # Portrait and media assets
│   ├── components/
│   │   ├── Blog/            # BlogList, BlogPost, BlogSection, CodeBlock, posts.js
│   │   ├── Contact/         # EmailJS form and contact channels
│   │   ├── Ecosystem/       # Interactive technical domain graph
│   │   ├── Engineering/     # CI/CD, DevSecOps, K8s, GitOps, Ansible, Observability
│   │   ├── Experience/      # Career timeline, contributions, education
│   │   ├── Footer/          # Site footer and quick links
│   │   ├── Hero/            # Hero command center and pipeline SVG
│   │   ├── Home/            # Main landing composition with lazy-loaded sections
│   │   ├── Navbar/          # Fixed navigation bar with scroll progress indicator
│   │   ├── NotFound/        # Client-side 404 route
│   │   ├── Philosophy/      # Editorial engineering principles section
│   │   └── Projects/        # Case studies with live & GitHub links
│   ├── config/
│   │   └── site.js          # Canonical URL and site-wide metadata
│   ├── hooks/
│   │   └── usePageTracking.js
│   ├── utils/               # Clipboard and date helpers
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
└── vite.config.js
```

---

## Getting Started

### Prerequisites

- Node.js 20.19+ (or 22 LTS) and npm 10+

### Installation & Local Development

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run lint` | Run ESLint across the repository |
| `npm run verify:blogs` | Check every post has matching markdown/image assets |
| `npm run build` | Build production bundle, blog pages, sitemap and robots into `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Deployment

Configured for **Netlify** static hosting with SPA routing handled by `public/_redirects` (`/* /index.html 200`) and security/cache headers in `netlify.toml`.

- **Build command:** `npm run build`
- **Publish directory:** `dist`

A container image is also available. Nginx runs unprivileged on port `8080`:

```bash
docker build -t narendra-portfolio .
docker run -d -p 8080:8080 narendra-portfolio
```
