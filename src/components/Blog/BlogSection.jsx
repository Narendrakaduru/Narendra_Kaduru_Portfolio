import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import blogs from "./posts.js";
import { BLOG_INDEX_PATH, postPath } from "../../config/site";
import { toDateTime } from "../../utils/date";
import "./Blog.css";

const BlogSection = () => {
  // Show the 5 newest technical articles in an editorial index on Home
  const recentPosts = [...blogs]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  return (
    <section
      className="eng-section eng-section--surface"
      id="blog"
      aria-labelledby="journal-heading"
    >
      <div className="eng-shell">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "1.5rem",
            marginBottom: "2.5rem",
          }}
        >
          <div className="eng-section-header" style={{ marginBottom: 0 }}>
            <div className="eng-section-meta">
              <span className="eng-section-index">12 ·</span>
              <span>Writing</span>
            </div>
            <h2 id="journal-heading" className="eng-section-title">
              Notes From the Engineering Floor.
            </h2>
            <p className="eng-section-subtitle">
              Practical guides on Ansible, Vagrant labs, Linux networking, YAML, and
              real-world engineering practices.
            </p>
          </div>

          <Link to={BLOG_INDEX_PATH} className="eng-btn eng-btn--primary">
            <span>View All {blogs.length} Articles</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="journal-list">
          {recentPosts.map((blog) => (
            <Link to={postPath(blog.slug)} className="journal-row" key={blog.id}>
              <div className="journal-meta-col">
                <span className="journal-tag">{blog.tag}</span>
                <time dateTime={toDateTime(blog.date)}>{blog.date}</time>
              </div>

              <div>
                <h3 className="journal-row-title">{blog.title}</h3>
                <p className="journal-row-excerpt">{blog.excerpt}</p>
              </div>

              <div className="journal-read-time">
                <BookOpen size={14} color="#38BDF8" aria-hidden="true" />
                <span>{blog.read_time} min read</span>
              </div>

              <span className="journal-arrow">
                <span>Read</span>
                <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BlogSection;
