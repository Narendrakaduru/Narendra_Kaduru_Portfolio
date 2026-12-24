import { motion as Motion } from "motion/react";
import "./Experience.css";

const CAREER_CHAPTERS = [
  {
    marker: "Current Role",
    current: true,
    role: "Senior Software Engineer",
    org: "Hyderabad, India",
    narrative:
      "Architecting and maintaining production DevOps delivery systems—spanning Jenkins pipeline development, Ansible automation, Docker & Kubernetes orchestration, DevSecOps security integration, database migration automation, and monitoring & observability.",
    tags: [
      "DevOps Engineering",
      "Jenkins CI/CD",
      "Ansible",
      "Docker & Kubernetes",
      "DevSecOps",
      "Flyway",
      "Prometheus & Grafana",
    ],
  },
  {
    marker: "Jan 2024 – Aug 2024",
    current: false,
    role: "Software Engineer",
    org: "Bangalore, India",
    narrative:
      "Developed and maintained Grafana dashboards and Prometheus monitoring for infrastructure, applications, and project metrics. Created Sphinx documentation, integrated monitoring alerts, and optimized visualization and metrics collection for performance tracking.",
    tags: ["Prometheus", "Grafana", "Monitoring Alerts", "Sphinx Docs"],
  },
  {
    marker: "Feb 2022 – Aug 2023",
    current: false,
    role: "Senior Software Engineer",
    org: "Hyderabad, India",
    narrative:
      "Managed CI/CD pipelines, Jenkins automation, deployments, and server migrations while ensuring secure and efficient application delivery. Implemented DevSecOps practices, build and release automation, and cloud/server optimizations to enhance performance and reliability.",
    tags: ["CI/CD Pipelines", "Server Migrations", "DevSecOps", "Release Automation"],
  },
];

const CONTRIBUTIONS = [
  {
    num: "01",
    title: "Unified JAR Deployment Pipeline",
    description:
      "Consolidated previously separated CI/CD processes into a unified deployment pipeline, integrating SonarQube, Fortify, and Black Duck security validations.",
    scope: "CI/CD + DevSecOps",
  },
  {
    num: "02",
    title: "One-Click Rehydration Pipeline",
    description:
      "Contributed to the first implementation and supported adoption across other projects.",
    scope: "Infra Automation",
  },
  {
    num: "03",
    title: "Flyway Database Migration Pipeline",
    description:
      "Automated database migration workflows for repeatable, version-controlled schema delivery.",
    scope: "Flyway + CI",
  },
  {
    num: "04",
    title: "Deployment Pipeline Automation",
    description:
      "Supported REVO, WCMS, 1Collection, and Enforce environments with standardized release automation.",
    scope: "Multi-Environment",
  },
];

const EDUCATION = [
  {
    degree: "Master of Computer Science",
    duration: "2015 – 2018",
    school: "JNTU ANANTAPUR",
    note: "Built a strong foundation in computer science fundamentals through hands-on project work in Angular, Node.js, and MongoDB. Graduated First Class with Distinction.",
  },
  {
    degree: "Bachelor of Computer Science",
    duration: "2011 – 2015",
    school: "JNTU ANANTAPUR",
    note: "Established core programming and web development fundamentals with HTML, CSS, and JavaScript, graduating First Class.",
  },
];

const Experience = () => {
  return (
    <section
      className="eng-section eng-section--void"
      id="experience"
      aria-labelledby="exp-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">09 ·</span>
            <span>Experience</span>
          </div>
          <h2 id="exp-heading" className="eng-section-title">
            Engineering Journey.
          </h2>
          <p className="eng-section-subtitle">
            Hands-on work building CI/CD pipelines, DevSecOps checks, infrastructure
            automation, database migration workflows, and production observability.
          </p>
        </div>

        {/* Horizontal Career Storyline */}
        <div className="exp-timeline-scroll">
          {CAREER_CHAPTERS.map((chapter, idx) => (
            <Motion.article
              key={chapter.role + chapter.org}
              className="exp-chapter"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
            >
              <div className="exp-chapter-marker">
                <span
                  className={`exp-chapter-dot ${
                    chapter.current ? "exp-chapter-dot--current" : ""
                  }`}
                  aria-hidden="true"
                />
                <span>{chapter.marker}</span>
              </div>
              <h3 className="exp-role-title">{chapter.role}</h3>
              <div className="exp-org">{chapter.org}</div>
              <p className="exp-narrative">{chapter.narrative}</p>
              <div className="exp-focus-list">
                {chapter.tags.map((tag) => (
                  <span className="k8s-chip" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </Motion.article>
          ))}
        </div>

        {/* Key Project Contributions */}
        <div className="exp-contrib-heading">
          Selected Engineering Contributions
        </div>
        <div className="exp-contrib-list">
          {CONTRIBUTIONS.map((item) => (
            <div className="exp-contrib-row" key={item.num}>
              <span className="exp-contrib-num">{item.num}</span>
              <h3 className="exp-contrib-title">{item.title}</h3>
              <p className="exp-contrib-desc">{item.description}</p>
              <span className="exp-contrib-scope">{item.scope}</span>
            </div>
          ))}
        </div>

        {/* Education */}
        <div className="exp-edu-band">
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", color: "var(--text-dim)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Education
          </div>
          {EDUCATION.map((edu) => (
            <div key={edu.degree}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.74rem", color: "#a14224" }}>
                {edu.duration} · {edu.school}
              </div>
              <h3 style={{ fontSize: "1rem", fontWeight: 600, margin: "0.25rem 0 0.35rem" }}>
                {edu.degree}
              </h3>
              <p style={{ fontSize: "0.86rem", color: "#6b645a", margin: 0 }}>{edu.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Experience;
