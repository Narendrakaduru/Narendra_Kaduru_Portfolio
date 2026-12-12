import { motion as Motion } from "motion/react";
import { ArrowUpRight, Globe } from "lucide-react";
import { DESIGN_DNA } from "../../design/designDNA";
import "./Projects.css";

const CASE_STUDIES = [
  {
    index: "CASE 01",
    title: "DevOps Compose Stack",
    github: "https://github.com/Narendrakaduru/Docker-Compose.git",
    problem:
      "Standing up self-hosted DevOps and infrastructure tooling across hosts required repetitive manual service setup and configuration.",
    workflow:
      "Repository Definition → Docker Compose Services → Isolated Networks & Volumes → Repeatable Self-Hosted Stack",
    technologies: ["Docker", "Docker Compose", "Jenkins", "Prometheus", "OpenVPN", "YAML"],
    contribution:
      "Authored a collection of Docker Compose definitions to deploy and configure self-hosted services including Jenkins, Prometheus, OpenVPN, Nextcloud, Plex, and Home Assistant.",
    outcome:
      "Enabled reproducible, single-command deployment and lifecycle management for multi-service tooling stacks.",
    snippet: `$ docker compose -f jenkins-prometheus/compose.yml up -d\n[+] Running 3/3\n ✔ Network ops-net     Created\n ✔ Container jenkins   Started\n ✔ Container prometheus Started`,
  },
  {
    index: "CASE 02",
    title: "VELTRIX UI Framework",
    live: "https://veltrix-ui.netlify.app/",
    github: "https://github.com/Narendrakaduru/veltrix",
    problem:
      "Building responsive web interfaces quickly without heavy runtime frameworks or complex build-tool overhead.",
    workflow:
      "Utility CSS + Component System → Theme Builder & Playground → npm Package & Netlify Docs Site",
    technologies: ["HTML", "CSS", "JavaScript", "npm (@narendra_kaduru/veltrix)", "Netlify"],
    contribution:
      "Designed and built VELTRIX, a zero-dependency utility-first CSS and UI component framework featuring 50+ components, 200+ utility classes, 2,050+ built-in icons, light/dark theming, and an interactive playground.",
    outcome:
      "Published as an installable npm package with full documentation, live component demos, and theme builder hosted on Netlify.",
    snippet: `$ npm install @narendra_kaduru/veltrix\n> import '@narendra_kaduru/veltrix/css';\n> import '@narendra_kaduru/veltrix';`,
  },
  {
    index: "CASE 03",
    title: "SKR College Web & CI/CD Pipeline",
    live: "https://skrcollege.netlify.app/",
    github: "https://github.com/Narendrakaduru/SKRcollege",
    problem:
      "Delivering an educational institution web portal with automated Maven packaging and containerized Tomcat deployment.",
    workflow:
      "GitHub Source → Jenkinsfile (mvn clean package) → WAR Artifact → Tomcat Docker Image / Netlify",
    technologies: ["Java", "Maven", "Jenkins", "Docker", "Apache Tomcat", "HTML / CSS", "Netlify"],
    contribution:
      "Built the SKR College of Engineering and Technology web application alongside a declarative Jenkinsfile pipeline and Tomcat Dockerfile packaging SKRcollege.war on port 8080.",
    outcome:
      "Automated build and container packaging workflows while publishing the live college portal on Netlify.",
    snippet: `$ docker build -t skrcollege:latest .\nFROM tomcat:latest\nCOPY ./target/SKRcollege.war /usr/local/tomcat/webapps/\nEXPOSE 8080`,
  },
  {
    index: "CASE 04",
    title: "Varakrupa Jewellery Showcase",
    live: "https://varakrupa.netlify.app/",
    github: "https://github.com/Narendrakaduru/varakrupa",
    problem:
      "Presenting curated jewellery collections, craftsmanship details, and upcoming lines in a structured multi-page web storefront.",
    workflow:
      "Multi-Page Semantic HTML → Custom CSS & JS Gallery → Continuous Deployment on Netlify",
    technologies: ["HTML5", "CSS3", "JavaScript", "Responsive Web Design", "Netlify"],
    contribution:
      "Developed the multi-page Varakrupa web experience spanning collections, craftsmanship, styling, upcoming releases, and contact workflows.",
    outcome:
      "Delivered a clean, responsive showcase website deployed live on Netlify.",
    snippet: `$ git push origin main\n> Netlify build: index.html, collection.html, craft.html\n> Published -> https://varakrupa.netlify.app/`,
  },
  {
    index: "CASE 05",
    title: "Ansible Playbooks Collection",
    github: "https://github.com/Narendrakaduru/Ansible-Playbooks.git",
    problem:
      "Manual server setup across cloud and web environments introduced configuration drift and inconsistent package/service states.",
    workflow:
      "Inventory Hosts → Modular Ansible Roles → Conditionals & Loops → Idempotent Host Configuration",
    technologies: ["Ansible", "YAML", "AWS EC2", "Apache", "Java / Tomcat", "Linux"],
    contribution:
      "Curated modular Ansible playbooks and roles automating EC2 resource management, Apache web server provisioning, Java/Tomcat installation, user/group administration, and monitoring metrics.",
    outcome:
      "Standardized repeatable server provisioning and configuration workflows using reusable looping and conditional patterns.",
    snippet: `$ ansible-playbook -i hosts.ini playbooks/tomcat-setup.yml\nTASK [Install Java & Tomcat] *********************\nchanged: [app-node-01]\nPLAY RECAP: ok=6 changed=2 failed=0`,
  },
  {
    index: "CASE 06",
    title: "Ansible CloudFormation Toolkit",
    github: "https://github.com/Narendrakaduru/ans_cft.git",
    problem:
      "Coordinating AWS infrastructure provisioning alongside OS-level configuration often required disconnected manual handoffs.",
    workflow:
      "CloudFormation Templates → Ansible Orchestration → AWS Resource Provisioning → Host Configuration",
    technologies: ["Ansible", "AWS CloudFormation", "YAML", "IaC"],
    contribution:
      "Built a hybrid Ansible and AWS CloudFormation toolkit combining reusable infrastructure templates with automated configuration workflows.",
    outcome:
      "Unified cloud infrastructure provisioning and post-provision host configuration into one repeatable workflow.",
    snippet: `$ ansible-playbook deploy-cft-stack.yml -e env=staging\nTASK [cloudformation : launch VPC & EC2 stack] ***\nchanged: [localhost] -> stack_status=CREATE_COMPLETE`,
  },
  {
    index: "CASE 07",
    title: "Flyway Migration",
    github: "https://github.com/Narendrakaduru/flyway_test.git",
    problem:
      "Ad-hoc database schema updates risk environment mismatches and unversioned changes during application releases.",
    workflow:
      "Versioned SQL Scripts → Flyway API / CLI → Checksum Validation → Automated Schema Migration",
    technologies: ["Flyway", "SQL", "Database Automation", "CI Integration"],
    contribution:
      "Implemented sample versioned migration scripts and test configurations leveraging Flyway's migration API.",
    outcome:
      "Established deterministic, version-tracked database schema evolution suitable for automated CI/CD pipelines.",
    snippet: `$ flyway migrate -configFiles=flyway.conf\nSuccessfully validated 4 migrations\nCurrent version of schema "public": 1.4\nMigrating schema "public" to version "1.5"`,
  },
  {
    index: "CASE 08",
    title: "Container Hostname Info App",
    github: "https://github.com/Narendrakaduru/container_info_app",
    problem:
      "Verifying load balancing, replica routing, and container scheduling behavior requires a lightweight probe target.",
    workflow:
      "Express Runtime → Docker Container Build → HTTP HTML & JSON Endpoints → Hostname Inspection",
    technologies: ["Node.js", "Express", "Docker", "REST API"],
    contribution:
      "Built a lightweight Node.js Express application packaged in Docker exposing a REST endpoint to display the active container hostname on both HTML and JSON endpoints.",
    outcome:
      "Provided a minimal containerized diagnostic target for testing container orchestration and traffic distribution.",
    snippet: `$ curl -s http://localhost:3000/api/info\n{"hostname":"app-7c9d4-a1x2z","status":"running"}`,
  },
  {
    index: "CASE 09",
    title: "Vagrant Infra Provisioning",
    github: "https://github.com/Narendrakaduru/vagrant-vb-infra.git",
    problem:
      "Local infrastructure testing across multi-VM topologies is slow and inconsistent when virtual machines are configured manually.",
    workflow:
      "Vagrantfile Definition → VirtualBox Provider → Automated Provisioning Scripts → Consistent Local Lab",
    technologies: ["Vagrant", "VirtualBox", "Shell Scripting", "Linux"],
    contribution:
      "Created Vagrant infrastructure provisioning scripts for automated, consistent multi-VM environment setup on VirtualBox.",
    outcome:
      "Enabled reproducible local DevOps lab environments ready for testing Ansible playbooks and cluster configurations.",
    snippet: `$ vagrant up\n==> node01: Booting VM...\n==> node01: Running provisioner: shell...\n==> node01: Provisioning complete.`,
  },
  {
    index: "CASE 10",
    title: "Automated VirtualBox VM Management",
    github: "https://github.com/Narendrakaduru/automate_Virtualbox_vm.git",
    problem:
      "Repeatedly creating, resetting, and tearing down test VMs manually consumes engineering time during CI/infra testing.",
    workflow:
      "Lifecycle Scripts → Vagrant & VBoxManage → Automated Provision / Teardown → Clean Test State",
    technologies: ["Vagrant", "VirtualBox", "Automation Scripts"],
    contribution:
      "Built a set of scripts and Vagrant configuration files to automate VirtualBox VM creation, destruction, and maintenance.",
    outcome:
      "Simplified VM lifecycle management for repeatable development and infrastructure testing.",
    snippet: `$ ./vm-lifecycle.sh rebuild\n[INFO] Destroying stale test VM...\n[INFO] Provisioning fresh VirtualBox instance...`,
  },
  {
    index: "CASE 11",
    title: "ZapBuy E-Commerce",
    github: "https://github.com/Narendrakaduru/zapbuy",
    problem:
      "Designing and delivering a complete full-stack web storefront integrating frontend state, backend APIs, and persistence.",
    workflow:
      "Angular SPA → Node.js REST Backend → MongoDB Persistence",
    technologies: ["Angular", "Node.js", "MongoDB", "JavaScript"],
    contribution:
      "Developed the full-stack ZapBuy e-commerce application combining an Angular frontend with a Node.js backend and MongoDB database.",
    outcome:
      "Delivered an end-to-end full-stack application foundation informing later CI/CD and containerization workflows.",
    snippet: `$ git clone https://github.com/Narendrakaduru/zapbuy\n> stack: Angular + Node.js + MongoDB`,
  },
];

export default function Projects() {
  return (
    <section
      className="eng-section eng-section--void"
      id="projects"
      aria-labelledby="projects-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">11 ·</span>
            <span>Projects</span>
          </div>
          <h2 id="projects-heading" className="eng-section-title">
            Selected Engineering Work.
          </h2>
          <p className="eng-section-subtitle">
            Open-source repositories and live deployments covering container stacks,
            Ansible automation, AWS CloudFormation, Flyway database migrations, Vagrant
            labs, UI systems, and full-stack web engineering.
          </p>
        </div>

        <div className="cases-list">
          {CASE_STUDIES.map((study, idx) => (
            <Motion.article
              className="case-entry"
              key={study.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: DESIGN_DNA.motion.durationReveal,
                delay: (idx % 3) * 0.05,
                ease: DESIGN_DNA.motion.easeEditorial,
              }}
            >
              <div className="case-header-row">
                <span className="case-index">{study.index}</span>
                <h3 className="case-title">{study.title}</h3>
                <div className="case-links-group">
                  {study.live && (
                    <a
                      href={study.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="case-live-link"
                    >
                      <Globe size={14} />
                      <span>Live Site</span>
                    </a>
                  )}
                  <a
                    href={study.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="case-repo-link"
                  >
                    <span>View Repository</span>
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>

              <div className="case-body-grid">
                <div className="case-facts">
                  <div className="case-workflow-strip">{study.workflow}</div>

                  <div>
                    <span className="case-fact-label">Engineering Problem</span>
                    <p className="case-fact-text">{study.problem}</p>
                  </div>

                  <div>
                    <span className="case-fact-label">My Contribution</span>
                    <p className="case-fact-text">{study.contribution}</p>
                  </div>

                  <div>
                    <span className="case-fact-label">Outcome</span>
                    <p className="case-fact-text">{study.outcome}</p>
                  </div>

                  <div className="case-tech-row">
                    {study.technologies.map((tech) => (
                      <span className="k8s-chip" key={tech}>
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="eng-terminal genjutsu-frame" style={{ alignSelf: "start" }}>
                  <div className="eng-terminal-bar">
                    <span>CLI Example</span>
                    <span>GitHub</span>
                  </div>
                  <pre
                    className="eng-terminal-body"
                    style={{
                      margin: 0,
                      whiteSpace: "pre-wrap",
                      fontSize: "0.74rem",
                      color: "#CBD5E1",
                    }}
                  >
                    {study.snippet}
                  </pre>
                </div>
              </div>
            </Motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
