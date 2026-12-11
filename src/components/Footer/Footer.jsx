import { Link } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { ArrowUp, ArrowUpRight, Download } from "lucide-react";
import "./Footer.css";

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="eng-footer">
      <div className="eng-shell">
        <div className="eng-footer-top">
          {/* Column 1: Brand & Summary */}
          <div className="eng-footer-brand-col">
            <HashLink smooth to="/#home" className="eng-footer-brand">
              <img
                src="/favicon.svg"
                alt=""
                width="36"
                height="36"
                className="eng-footer-mark"
                aria-hidden="true"
              />
              <div>
                <div className="eng-footer-name">Narendra Kaduru</div>
                <div className="eng-footer-role">
                  Senior Software Engineer · DevOps &amp; Cloud
                </div>
              </div>
            </HashLink>

            <p className="eng-footer-bio">
              Designing reliable delivery pipelines, reproducible infrastructure,
              security-first automation, and cloud-native platforms.
            </p>

            <a
              href="/resume/Narendra_Kaduru_DevOps_Resume_2026.docx"
              download
              className="eng-footer-resume"
            >
              <Download size={13} />
              <span>Download Resume (.docx)</span>
            </a>
          </div>

          {/* Column 2: Site Sections */}
          <nav className="eng-footer-col" aria-label="Footer navigation">
            <h3 className="eng-footer-heading">Explore</h3>
            <ul className="eng-footer-list eng-footer-list--two-col">
              <li><HashLink smooth to="/#home">Home</HashLink></li>
              <li><HashLink smooth to="/#philosophy">Philosophy</HashLink></li>
              <li><HashLink smooth to="/#engineering">CI/CD</HashLink></li>
              <li><HashLink smooth to="/#kubernetes">Kubernetes</HashLink></li>
              <li><HashLink smooth to="/#experience">Experience</HashLink></li>
              <li><HashLink smooth to="/#technologies">Technologies</HashLink></li>
              <li><HashLink smooth to="/#projects">Projects</HashLink></li>
              <li><Link to="/blogs">Blog</Link></li>
            </ul>
          </nav>

          {/* Column 3: Direct Links */}
          <div className="eng-footer-col">
            <h3 className="eng-footer-heading">Connect</h3>
            <ul className="eng-footer-list">
              <li>
                <a href="mailto:kadurunarendra@gmail.com">
                  <span>kadurunarendra@gmail.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/narendra-kaduru-9b3a49241/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight size={12} />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/Narendrakaduru"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>GitHub</span>
                  <ArrowUpRight size={12} />
                </a>
              </li>
              <li>
                <a
                  href="https://codepen.io/Narendrakaduru"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>CodePen</span>
                  <ArrowUpRight size={12} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Back to Top */}
        <div className="eng-footer-bottom">
          <div className="eng-footer-copy">
            © {new Date().getFullYear()} Narendra Kaduru. All rights reserved.
          </div>

          <div className="eng-footer-bottom-right">
            <span className="eng-footer-loc">Andhra Pradesh, India</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="eng-footer-top-btn"
              aria-label="Scroll back to top"
            >
              <span>Back to top</span>
              <ArrowUp size={13} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
