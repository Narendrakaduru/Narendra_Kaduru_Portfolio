import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { HashLink } from "react-router-hash-link";
import { Menu, X } from "lucide-react";
import { hashScroll } from "../../utils/scroll";
import "./Navbar.css";

const NAV_ITEMS = [
  { label: "Home", to: "/#home" },
  { label: "Engineering", to: "/#engineering" },
  { label: "Experience", to: "/#experience" },
  { label: "Technologies", to: "/#technologies" },
  { label: "Projects", to: "/#projects" },
  { label: "Blog", to: "/blogs" },
  { label: "Contact", to: "/#contact" },
];

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 32);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(ratio);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [location.pathname]);

  // Close the mobile menu after in-app navigation.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const isActive = (to) => {
    if (to === "/blogs") {
      return (
        location.pathname === "/blogs" ||
        location.pathname.startsWith("/blog/")
      );
    }
    if (to === "/#home") {
      return (
        location.pathname === "/" &&
        (location.hash === "" || location.hash === "#home")
      );
    }
    return location.pathname === "/" && location.hash === to.replace("/", "");
  };

  return (
    <header className={`eng-navbar ${isScrolled ? "eng-navbar--scrolled" : ""}`}>
      <div
        className="eng-scroll-progress"
        style={{ width: `${scrollProgress * 100}%` }}
        aria-hidden="true"
      />
      <nav className="eng-navbar-inner" aria-label="Primary navigation">
        <HashLink
          to="/#home"
          scroll={hashScroll}
          timeout={8000}
          className="eng-brand"
          onClick={closeMenu}
        >
          <span className="eng-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 48" className="eng-brand-svg">
              <defs>
                <linearGradient
                  id="nkMarkGrad"
                  x1="23"
                  y1="33"
                  x2="33"
                  y2="18"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              {/* Terminal frame */}
              <rect
                x="2.5"
                y="5.5"
                width="43"
                height="37"
                rx="7"
                fill="#0B1220"
                stroke="#334155"
                strokeWidth="1.8"
              />
              {/* NK ligature sharing one stem */}
              <path
                d="M13 33V18l10 15V18"
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="4.2"
                strokeLinejoin="round"
                strokeLinecap="square"
              />
              {/* Deploy / monitor branches with a wide, open angle */}
              <path
                d="M23 25.5l9-7M23 25.5l9 7"
                fill="none"
                stroke="url(#nkMarkGrad)"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <circle cx="32" cy="18.5" r="2.4" fill="#22C55E" />
              <circle cx="32" cy="32.5" r="2.4" fill="#38BDF8" />
            </svg>
          </span>
          <span className="eng-brand-text">
            <span className="eng-brand-name">Narendra Kaduru</span>
            <span className="eng-brand-role">DevOps &amp; Cloud Engineer</span>
          </span>
        </HashLink>

        <button
          ref={toggleRef}
          type="button"
          className="eng-menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <ul
          id="primary-navigation"
          className={`eng-nav-links ${menuOpen ? "eng-nav-links--open" : ""}`}
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.to);
            return (
              <li key={item.label}>
                <HashLink
                  to={item.to}
                  scroll={hashScroll}
                  timeout={8000}
                  className={`eng-nav-link ${active ? "eng-nav-link--active" : ""}`}
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </HashLink>
              </li>
            );
          })}
          <li className="eng-nav-status" title="Open for DevOps engineering roles">
            <span className="eng-status-dot" aria-hidden="true" />
            <span>Available</span>
          </li>
        </ul>
      </nav>
    </header>
  );
};

export default Navbar;
