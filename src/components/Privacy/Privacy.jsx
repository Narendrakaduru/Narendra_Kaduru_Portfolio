import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import Seo from "../Seo";
import SkipLink from "../SkipLink";
import {
  PRIVACY_DESCRIPTION,
  PRIVACY_MARKDOWN,
  PRIVACY_PATH,
  PRIVACY_TITLE,
} from "../../content/privacy";
import "../Blog/Blog.css";
import "./Privacy.css";

const privacyComponents = {
  a({ href = "", children, ...props }) {
    const external = /^https?:\/\//i.test(href);
    if (external) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
          {children}
        </a>
      );
    }
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  },
  table({ children, ...props }) {
    return (
      <div className="table-scroll">
        <table {...props}>{children}</table>
      </div>
    );
  },
};

const Privacy = () => (
  <>
    <Seo
      title={PRIVACY_TITLE}
      description={PRIVACY_DESCRIPTION}
      path={PRIVACY_PATH}
    />
    <SkipLink />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="privacy-page eng-grid-bg">
      <div className="eng-shell">
        <article className="post-container privacy-content">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={privacyComponents}
          >
            {PRIVACY_MARKDOWN}
          </ReactMarkdown>
        </article>
      </div>
    </main>
    <Footer />
  </>
);

export default Privacy;
