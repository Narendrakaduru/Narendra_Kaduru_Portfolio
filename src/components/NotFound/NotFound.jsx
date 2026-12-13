import { Helmet } from "@dr.pogodin/react-helmet";
import { Link } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import { SITE_NAME, SITE_URL } from "../../config/site";

const NotFound = () => (
  <>
    <Helmet>
      <title>Page not found | {SITE_NAME}</title>
      <meta name="robots" content="noindex, follow" />
      <meta name="description" content="The requested page could not be found." />
      <link rel="canonical" href={`${SITE_URL}/404`} />
    </Helmet>

    <a href="#main-content" className="sr-only-focusable">
      Skip to main content
    </a>
    <Navbar />

    <main id="main-content" className="blog-post-container">
      <div className="eng-shell">
        <div className="blog-post">
          <Link to="/" className="blog-back-link">
            <ArrowLeft size={14} />
            <span>Back to portfolio</span>
          </Link>

          <div className="post-container">
            <p
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--accent-amber)",
                fontSize: "0.75rem",
                letterSpacing: "0.12em",
                marginTop: 0,
              }}
            >
              404 · ROUTE NOT FOUND
            </p>
            <h1>This page does not exist.</h1>
            <p>
              The link may be outdated, or the page may have moved. Use the
              navigation above, or head back to the engineering journal.
            </p>
            <p style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <Link to="/" className="eng-btn eng-btn--primary">
                <Home size={14} />
                <span>Return home</span>
              </Link>
              <Link to="/blogs" className="eng-btn">
                <span>Browse the journal</span>
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>

    <Footer />
  </>
);

export default NotFound;
