import { Suspense, lazy, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, BookOpen, RotateCcw } from "lucide-react";
import blogs, { getRelatedPosts } from "./posts.js";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import ShareBar from "./ShareBar";
import Seo from "../Seo";
import SkipLink from "../SkipLink";
import {
  BLOG_INDEX_PATH,
  SITE_NAME,
  SOCIAL_PREVIEW_IMAGE,
  postPath,
  postUrl,
} from "../../config/site";
import { toDateTime } from "../../utils/date";
import "./Blog.css";

const CodeBlock = lazy(() => import("./CodeBlock"));

// react-markdown passes its AST node to every renderer. Copy the remaining
// props before dropping `node` so React's frozen dev-mode props are untouched.
function domProps(props) {
  const next = { ...props };
  delete next.node;
  return next;
}

const markdownComponents = {
  // react-markdown wraps fenced code in <pre>. Returning CodeBlock (a div)
  // from the code renderer would create invalid <pre><div> nesting, so the
  // block is handled here and the outer <pre> is removed.
  pre({ children }) {
    const codeElement = Array.isArray(children) ? children[0] : children;
    const className = codeElement?.props?.className || "";
    const match = /language-([\w-]+)/.exec(className);

    if (match) {
      const value = String(codeElement?.props?.children ?? "");
      return (
        <Suspense
          fallback={
            <pre className="code-block-fallback" tabIndex={0}>
              <code>{value.replace(/\n+$/, "")}</code>
            </pre>
          }
        >
          <CodeBlock language={match[1]} value={value} />
        </Suspense>
      );
    }

    return (
      <pre tabIndex={0}>{children}</pre>
    );
  },
  code({ className, children, ...props }) {
    return (
      <code className={className} {...domProps(props)}>
        {children}
      </code>
    );
  },
  img({ alt, ...props }) {
    return (
      <img
        alt={alt || ""}
        loading="lazy"
        decoding="async"
        {...domProps(props)}
      />
    );
  },
  table({ children, ...props }) {
    return (
      <div className="table-scroll">
        <table {...domProps(props)}>{children}</table>
      </div>
    );
  },
  input({ type = "text", checked, disabled, ...props }) {
    // GFM task lists render bare checkboxes; give them an accessible name.
    if (type === "checkbox") {
      return (
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          readOnly
          aria-label={checked ? "Completed task" : "Incomplete task"}
          {...domProps(props)}
        />
      );
    }
    return <input type={type} disabled={disabled} {...domProps(props)} />;
  },
  a({ href, children, ...props }) {
    const isExternal = /^https?:\/\//i.test(href || "");

    // Internal links route client-side; a plain <a> would reload the whole app.
    if (!isExternal && href?.startsWith("/")) {
      return (
        <Link to={href} {...domProps(props)}>
          {children}
        </Link>
      );
    }

    return (
      <a
        href={href}
        {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...domProps(props)}
      >
        {children}
      </a>
    );
  },
};

const BlogPost = () => {
  const { id } = useParams();
  const post = blogs.find((p) => p.slug === id);
  const [fetchState, setFetchState] = useState(() => ({
    slug: post?.slug ?? null,
    status: post ? "loading" : "notfound",
    content: "",
  }));
  const [reloadKey, setReloadKey] = useState(0);
  // Natural size of the cover, read once it loads, so the client-rendered
  // Open Graph tags carry the same dimensions as the static HTML.
  const [coverSize, setCoverSize] = useState(null);

  useEffect(() => {
    if (!post) {
      setFetchState({ slug: null, status: "notfound", content: "" });
      return undefined;
    }

    const controller = new AbortController();
    setFetchState({ slug: post.slug, status: "loading", content: "" });

    fetch(`/blogs/${post.slug}.md`, {
      signal: controller.signal,
      cache: "no-cache",
    })
      .then(async (res) => {
        if (res.status === 404) {
          const error = new Error("Post not found");
          error.code = "notfound";
          throw error;
        }
        if (!res.ok) {
          const error = new Error("Post request failed");
          error.code = "network";
          throw error;
        }

        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("text/html")) {
          const error = new Error("Post not found");
          error.code = "notfound";
          throw error;
        }

        return res.text();
      })
      .then((text) => {
        if (text.trim().toLowerCase().startsWith("<!doctype html")) {
          const error = new Error("Post not found");
          error.code = "notfound";
          throw error;
        }
        setFetchState({ slug: post.slug, status: "ready", content: text });
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setFetchState({
          slug: post.slug,
          status: error.code === "notfound" ? "notfound" : "error",
          content: "",
        });
      });

    return () => controller.abort();
  }, [post, reloadKey]);

  if (!post) {
    return (
      <>
        <Seo
          title="Post not found | Narendra Kaduru"
          description="The requested engineering journal article could not be found."
          path={`/blog/${id || ""}`}
          noindex
        />
        <SkipLink />
        <Navbar />
        <main id="main-content" tabIndex={-1} className="blog-post-container">
          <div className="eng-shell">
            <Link to={BLOG_INDEX_PATH} className="blog-back-link">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Engineering Journal</span>
            </Link>
            <div className="blog-fetch-message" role="alert">
              <h1>Post not found</h1>
              <p>
                This article is not part of the engineering journal. Browse the
                index to find a published write-up.
              </p>
              <Link to={BLOG_INDEX_PATH} className="eng-btn eng-btn--primary">
                Browse articles
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const publishedTime = post.publishedAt || toDateTime(post.date);
  // Navigating between articles reuses this component. Ignore the previous
  // article's state until the effect for the new slug has run.
  const currentState =
    fetchState.slug === post.slug
      ? fetchState
      : { status: "loading", content: "" };
  const isLoading = currentState.status === "loading";
  // A failed markdown fetch is transient: the article still exists and has
  // static content, so never deindex it. Only unknown slugs are noindex.
  const noindex = currentState.status === "notfound";
  const relatedPosts = getRelatedPosts(post);

  return (
    <>
      <Seo
        title={`${post.title} | ${SITE_NAME}`}
        description={post.excerpt}
        path={postPath(post.slug)}
        image={post.image || SOCIAL_PREVIEW_IMAGE}
        imageAlt={post.title}
        imageWidth={coverSize?.slug === post.slug ? coverSize.width : undefined}
        imageHeight={coverSize?.slug === post.slug ? coverSize.height : undefined}
        type="article"
        noindex={noindex}
        article={
          publishedTime
            ? {
                publishedTime,
                author: SITE_NAME,
                section: post.tag,
              }
            : null
        }
      />

      <SkipLink />
      <Navbar />

      <main id="main-content" tabIndex={-1} className="blog-post-container">
        <div className="eng-shell">
          <div className="blog-post">
            <Link to={BLOG_INDEX_PATH} className="blog-back-link">
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back to Engineering Journal</span>
            </Link>

            <div className="blog-post-meta">
              <span className="journal-tag">{post.tag}</span>
              <time dateTime={publishedTime}>{post.date}</time>
              <span className="blog-post-readtime">
                <BookOpen size={13} color="#a14224" aria-hidden="true" />
                {post.read_time} min read
              </span>
            </div>

            <p className="blog-post-byline">
              By <Link to="/">Narendra Kaduru</Link>, DevOps and Cloud Engineer
            </p>

            <ShareBar
              title={post.title}
              description={post.excerpt}
              url={postUrl(post.slug)}
              variant="strip"
            />

            <article className="post-container" aria-busy={isLoading}>
              {post.image && (
                <img
                  src={post.image}
                  alt={post.title}
                  className="blog-feature-image"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth && naturalHeight) {
                      setCoverSize({
                        slug: post.slug,
                        width: naturalWidth,
                        height: naturalHeight,
                      });
                    }
                  }}
                />
              )}

              {isLoading && (
                <div className="blog-fetch-message" role="status" aria-live="polite">
                  <h1>{post.title}</h1>
                  <p>Loading article markdown...</p>
                </div>
              )}

              {currentState.status === "error" && (
                <div className="blog-fetch-message" role="alert">
                  <h1>Article could not be loaded</h1>
                  <p>
                    The network request failed. Check your connection and try
                    again.
                  </p>
                  <button
                    type="button"
                    className="eng-btn eng-btn--primary"
                    onClick={() => setReloadKey((key) => key + 1)}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {currentState.status === "notfound" && (
                <div className="blog-fetch-message" role="alert">
                  <h1>Article unavailable</h1>
                  <p>
                    The markdown file for this post is missing. The journal index
                    still lists every published article.
                  </p>
                  <Link to={BLOG_INDEX_PATH} className="eng-btn eng-btn--primary">
                    Back to all articles
                  </Link>
                </div>
              )}

              {currentState.status === "ready" && (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={markdownComponents}
                >
                  {currentState.content}
                </ReactMarkdown>
              )}
            </article>

            <ShareBar
              title={post.title}
              description={post.excerpt}
              url={postUrl(post.slug)}
              label="Share this article"
              variant="card"
            />

            {relatedPosts.length > 0 && (
              <nav className="blog-related" aria-label="Related articles">
                <h2>Related articles</h2>
                <ul>
                  {relatedPosts.map((related) => (
                    <li key={related.id}>
                      <Link to={postPath(related.slug)}>
                        {related.title}
                      </Link>
                      <span>{related.tag}</span>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
};

export default BlogPost;
