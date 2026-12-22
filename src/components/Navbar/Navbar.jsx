import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import "./Navbar.css";

const NAV_ITEMS = [
  { label: "Home", to: "/#home" },
  { label: "Engineering", to: "/#engineering" },
  { label: "Experience", to: "/#experience" },
  { label: "Technologies", to: "/#technologies" },
  { label: "Projects", to: "/#projects" },
  { label: "Blog", to: "/blogs/" },
  { label: "Contact", to: "/#contact" },
];

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 32);

      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(ratio);
    };

    // Scroll fires far more often than the browser paints; coalesce the state
    // updates into one per animation frame.
    let frame = null;
    const schedule = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        onScroll();
      });
    };

    onScroll();
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [location.pathname]);

  // A route/hash change always dismisses the mobile menu.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const firstLink = menuRef.current?.querySelector("a");
    const frame = window.requestAnimationFrame(() => firstLink?.focus());

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const isActive = (to) => {
    if (to.startsWith("/blogs")) {
      return (
        location.pathname === "/blogs" ||
        location.pathname === "/blogs/" ||
        location.pathname.startsWith("/blog/")
      );
    }
    if (location.pathname !== "/") return false;
    const targetHash = to.replace("/", "");
    return (
      location.hash === targetHash ||
      (targetHash === "#home" && !location.hash)
    );
  };

  const currentValue = (to) => {
    if (!isActive(to)) return undefined;
    return to.startsWith("/#") ? "location" : "page";
  };

  return (
    <header className={`eng-navbar ${isScrolled ? "eng-navbar--scrolled" : ""}`}>
      <div
        className="eng-scroll-progress"
        style={{ width: `${scrollProgress * 100}%` }}
        aria-hidden="true"
      />
      <nav className="eng-navbar-inner" aria-label="Primary navigation">
        <Link to="/#home" className="eng-brand" onClick={closeMenu}>
          <span className="eng-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 64 64" className="eng-brand-svg" focusable="false">
              <defs>
                <linearGradient id="nkK" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              {/* Terminal badge frame */}
              <rect
                x="2.5"
                y="2.5"
                width="59"
                height="59"
                rx="15"
                fill="#0D111B"
                stroke="#334155"
                strokeWidth="2.5"
              />
              {/* Prompt >_ */}
              <path
                d="M12 10L19 14.5L12 19"
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M22 19H32"
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {/* NK monogram: N in light ink, K in a blue-violet gradient */}
              <path
                d="M15 54V28L33 54V28"
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M31 41L49 27M31 41L49 55"
                fill="none"
                stroke="url(#nkK)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="eng-brand-text">
            <span className="eng-brand-name">Narendra Kaduru</span>
            <span className="eng-brand-role">DevOps &amp; Cloud Engineer</span>
          </span>
        </Link>

        <button
          type="button"
          ref={toggleRef}
          className="eng-menu-toggle"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="primary-nav-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>

        <ul
          id="primary-nav-menu"
          ref={menuRef}
          className={`eng-nav-links ${menuOpen ? "eng-nav-links--open" : ""}`}
        >
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <Link
                to={item.to}
                className={`eng-nav-link ${isActive(item.to) ? "eng-nav-link--active" : ""}`}
                aria-current={currentValue(item.to)}
                onClick={closeMenu}
              >
                {item.label}
              </Link>
            </li>
          ))}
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
