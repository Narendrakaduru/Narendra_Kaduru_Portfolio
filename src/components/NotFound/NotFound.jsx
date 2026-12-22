import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import Seo from "../Seo";
import SkipLink from "../SkipLink";
import "./NotFound.css";

const NotFound = () => (
  <>
    <Seo
      title="Page not found | Narendra Kaduru"
      description="The requested route does not exist."
      path="/404"
      noindex
    />
    <SkipLink />
    <Navbar />
    <main
      id="main-content"
      tabIndex={-1}
      className="not-found-page eng-grid-bg"
    >
      <div className="eng-shell">
        <div className="not-found-panel">
          <p className="not-found-kicker">
            <Compass size={14} aria-hidden="true" />
            Route not found
          </p>
          <h1>404 — This route was never deployed.</h1>
          <p>
            The URL may be stale, mistyped, or removed. Head back to the
            engineering journal or the main portfolio.
          </p>
          <div className="not-found-actions">
            <Link to="/" className="eng-btn eng-btn--primary">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Back to home</span>
            </Link>
            <Link to="/blogs/" className="eng-btn">
              <span>Browse articles</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
    <Footer />
  </>
);

export default NotFound;
