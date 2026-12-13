import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Helmet } from "@dr.pogodin/react-helmet";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, BookOpen } from "lucide-react";
import blogs from "./posts.js";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import CodeBlock from "./CodeBlock";
import ShareBar from "./ShareBar";
import "./Blog.css";

const SITE_URL = "https://narendra-kaduru.netlify.app";

const BlogPost = () => {
  const { id } = useParams();
  const post = blogs.find((p) => p.slug === id);
  const [content, setContent] = useState("");

  useEffect(() => {
    if (!post) return;
    setContent("");

    fetch(`/blogs/${post.slug}.md`)
      .then((res) => {
        const contentType = res.headers.get("content-type");
        if (!res.ok || (contentType && contentType.includes("text/html"))) {
          throw new Error("Post not found");
        }
        return res.text();
      })
      .then((text) => {
        if (text.trim().toLowerCase().startsWith("<!doctype html")) {
          throw new Error("Post not found");
        }
        setContent(text);
      })
      .catch(() =>
        setContent("# 404 Not Found\nThe blog post could not be loaded.")
      );
  }, [post]);

  if (!post) {
    return (
      <>
        <Navbar />
        <main className="blog-post-container">
          <div className="eng-shell">
            <Link to="/blogs" className="blog-back-link">
              <ArrowLeft size={14} />
              <span>Back to Engineering Journal</span>
            </Link>
            <h2>Post not found</h2>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{post.title} | Narendra Kaduru</title>
        <meta name="description" content={post.excerpt} />
        <link
          rel="canonical"
          href={`${SITE_URL}/blog/${post.slug}`}
        />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={post.title} />
        {post.image ? (
          <meta
            property="og:image"
            content={`${SITE_URL}${post.image}`}
          />
        ) : null}
        <meta property="og:description" content={post.excerpt} />
        <meta
          property="og:url"
          content={`${SITE_URL}/blog/${post.slug}`}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={post.title} />
        <meta name="twitter:description" content={post.excerpt} />
        {post.image ? (
          <meta
            name="twitter:image"
            content={`${SITE_URL}${post.image}`}
          />
        ) : null}
      </Helmet>

      <Navbar />

      <main className="blog-post-container">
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
              <span>{post.date}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                <BookOpen size={13} color="#38BDF8" />
                {post.read_time} min read
              </span>
            </div>

            <ShareBar
              title={post.title}
              description={post.excerpt}
              url={`${SITE_URL}/blog/${post.slug}`}
              variant="strip"
            />

            <article className="post-container">
              {post.image && (
                <img
                  src={post.image}
                  alt={post.title}
                  className="blog-feature-image"
                />
              )}

              {content === "" ? (
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.85rem", color: "#94A3B8" }}>
                  Loading article markdown...
                </div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ inline, className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || "");
                      if (!inline && match) {
                        return (
                          <CodeBlock
                            language={match[1]}
                            value={String(children).replace(/\n$/, "")}
                          />
                        );
                      }
                      return (
                        <code className={className} {...props}>
                          {children}
                        </code>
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
              url={`${SITE_URL}/blog/${post.slug}`}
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
