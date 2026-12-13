import { useParams, Link } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { Helmet } from "@dr.pogodin/react-helmet";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, BookOpen } from "lucide-react";
import blogs from "./posts.js";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import ShareBar from "./ShareBar";
import {
  SITE_NAME,
  SITE_URL,
  SOCIAL_IMAGE_URL,
} from "../../config/site";
import { toISODate, toISOString } from "../../utils/date";
import "./Blog.css";

const CodeBlock = lazy(() => import("./CodeBlock"));

const hasHtmlContentType = (response) => {
  const contentType = response.headers.get("content-type");
  return Boolean(contentType && contentType.includes("text/html"));
};

const BlogPost = () => {
  const { id } = useParams();
  const post = blogs.find((p) => p.slug === id);
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (!post) return undefined;

    const controller = new AbortController();
    setContent("");
    setStatus("loading");

    fetch(`/blogs/${post.slug}.md`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404) {
          const error = new Error("Post not found");
          error.code = "NOT_FOUND";
          throw error;
        }
        if (!response.ok || hasHtmlContentType(response)) {
          const error = new Error(`Unable to load post (${response.status})`);
          error.code = "NOT_FOUND";
          throw error;
        }

        const text = await response.text();
        if (text.trim().toLowerCase().startsWith("<!doctype html")) {
          const error = new Error("Post not found");
          error.code = "NOT_FOUND";
          throw error;
        }
        return text;
      })
      .then((text) => {
        if (controller.signal.aborted) return;
        setContent(text);
        setStatus("ready");
      })
      .catch((error) => {
        // Ignore aborted requests caused by navigating to another article.
        if (controller.signal.aborted || error.name === "AbortError") return;
        setStatus(error.code === "NOT_FOUND" ? "notfound" : "error");
      });

    return () => controller.abort();
  }, [post]);

  if (!post) {
    return (
      <>
        <Helmet>
          <title>Post not found | {SITE_NAME}</title>
          <meta name="robots" content="noindex, follow" />
          <meta name="description" content="The requested article could not be found." />
        </Helmet>

        <a href="#main-content" className="sr-only-focusable">
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="blog-post-container">
          <div className="eng-shell">
            <div className="blog-post">
              <Link to="/blogs" className="blog-back-link">
                <ArrowLeft size={14} />
                <span>Back to Engineering Journal</span>
              </Link>
              <div className="post-container">
                <h1>Article not found.</h1>
                <p>
                  This article does not exist, or its address has changed. Browse
                  the journal to find the right post.
                </p>
                <Link to="/blogs" className="eng-btn eng-btn--primary">
                  Browse the journal
                </Link>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;
  // Social scrapers have inconsistent WebP support, so cards always reuse the
  // exported 1200x630 PNG artwork rather than the in-article WebP cover.
  const imageUrl = SOCIAL_IMAGE_URL;
  const publishedTime = toISOString(post.date);
  const dateTime = toISODate(post.date);
  const articleUnavailable = status === "notfound";

  return (
    <>
      <Helmet>
        <title>{post.title} | Narendra Kaduru</title>
        <meta name="description" content={post.excerpt} />
        <link rel="canonical" href={canonicalUrl} />
        {articleUnavailable && <meta name="robots" content="noindex" />}
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={post.excerpt} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={imageUrl} />
        <meta property="og:image:alt" content={post.title} />
        {publishedTime && (
          <meta property="article:published_time" content={publishedTime} />
        )}
        <meta property="article:author" content={SITE_NAME} />
        <meta property="article:section" content={post.tag} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={post.title} />
        <meta name="twitter:description" content={post.excerpt} />
        <meta name="twitter:image" content={imageUrl} />
        <meta name="twitter:image:alt" content={post.title} />
      </Helmet>

      <a href="#main-content" className="sr-only-focusable">
        Skip to main content
      </a>
      <Navbar />

      <main id="main-content" className="blog-post-container">
        <div className="eng-shell">
          <div className="blog-post">
            <Link to="/blogs" className="blog-back-link">
              <ArrowLeft size={14} />
              <span>Back to Engineering Journal</span>
            </Link>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "1rem",
                alignItems: "center",
                fontFamily: "var(--font-mono)",
                fontSize: "0.75rem",
                color: "#94A3B8",
                marginBottom: "1.25rem",
              }}
            >
              <span className="journal-tag">{post.tag}</span>
              <time dateTime={dateTime}>{post.date}</time>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                <BookOpen size={13} color="#38BDF8" />
                {post.read_time} min read
              </span>
            </div>

            <ShareBar
              title={post.title}
              description={post.excerpt}
              url={canonicalUrl}
              variant="strip"
            />

            <article
              className="post-container"
              aria-busy={status === "loading"}
            >
              {post.image && (
                <img
                  src={post.image}
                  alt={post.title}
                  className="blog-feature-image"
                  decoding="async"
                  fetchPriority="high"
                />
              )}

              {status === "loading" && (
                <div className="post-status" role="status" aria-live="polite">
                  Loading article markdown...
                </div>
              )}

              {status === "notfound" && (
                <div className="post-status post-status--error" role="alert">
                  <strong>This article is unavailable.</strong>
                  <p>
                    The markdown source could not be found. Return to the journal
                    to pick another article.
                  </p>
                  <Link to="/blogs" className="eng-btn">
                    Browse the journal
                  </Link>
                </div>
              )}

              {status === "error" && (
                <div className="post-status post-status--error" role="alert">
                  <strong>Unable to load this article.</strong>
                  <p>
                    Check your connection and try again. You can also email{" "}
                    <a href="mailto:kadurunarendra@gmail.com">
                      kadurunarendra@gmail.com
                    </a>
                    .
                  </p>
                  <button
                    type="button"
                    className="eng-btn"
                    onClick={() => window.location.reload()}
                  >
                    Retry
                  </button>
                </div>
              )}

              {status === "ready" && (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    // ReactMarkdown wraps fenced code in <pre>. Render the
                    // pre's children directly so our CodeBlock <div> is not
                    // nested inside an invalid <pre><div> structure.
                    pre({ children }) {
                      return <>{children}</>;
                    },
                    code({ node: _node, className, children, ...props }) {
                      const match = /language-([\w-]+)/.exec(className || "");
                      const value = String(children);
                      const isBlock = Boolean(match) || value.includes("\n");

                      if (isBlock) {
                        const language = match ? match[1] : "text";
                        const code = value.replace(/\n$/, "");
                        return (
                          <Suspense
                            fallback={
                              <pre className="code-fallback">
                                <code>{code}</code>
                              </pre>
                            }
                          >
                            <CodeBlock language={language} value={code} />
                          </Suspense>
                        );
                      }

                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
                      );
                    },
                    img({ node: _node, alt = "", ...props }) {
                      return (
                        <img
                          {...props}
                          alt={alt}
                          loading="lazy"
                          decoding="async"
                        />
                      );
                    },
                    table({ node: _node, ...props }) {
                      return (
                        <div
                          className="post-table-scroll"
                          role="region"
                          aria-label="Scrollable table"
                          tabIndex={0}
                        >
                          <table {...props} />
                        </div>
                      );
                    },
                  }}
                >
                  {content}
                </ReactMarkdown>
              )}
            </article>

            <ShareBar
              title={post.title}
              description={post.excerpt}
              url={canonicalUrl}
              label="Share this article"
              variant="card"
            />
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default BlogPost;
