import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Filter, Search, SortDesc } from "lucide-react";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import blogs, { byNewest } from "./posts.js";
import ShareBar from "./ShareBar";
import Seo from "../Seo";
import SkipLink from "../SkipLink";
import { BLOG_INDEX_PATH, absoluteUrl, postPath } from "../../config/site";
import { toDateTime } from "../../utils/date";
import "./Blog.css";

const BLOG_TITLE = "Notes From the Engineering Floor | Narendra Kaduru";
const BLOG_DESCRIPTION =
  "Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.";

const BlogList = () => {
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState("All");
  const [sortBy, setSortBy] = useState("date-desc");

  const allTags = ["All", ...new Set(blogs.map((blog) => blog.tag))];

  const filteredAndSortedBlogs = blogs
    .filter((blog) => {
      const q = search.toLowerCase();
      const matchesSearch =
        blog.title.toLowerCase().includes(q) ||
        blog.excerpt.toLowerCase().includes(q) ||
        blog.tag.toLowerCase().includes(q);
      const matchesTag = activeTag === "All" || blog.tag === activeTag;
      return matchesSearch && matchesTag;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") return byNewest(a, b);
      if (sortBy === "date-asc") return byNewest(b, a);
      if (sortBy === "read-asc") return Number(a.read_time) - Number(b.read_time);
      if (sortBy === "read-desc") return Number(b.read_time) - Number(a.read_time);
      if (sortBy === "title-asc") return a.title.localeCompare(b.title);
      if (sortBy === "title-desc") return b.title.localeCompare(a.title);
      return 0;
    });

  return (
    <>
      <Seo
        title={BLOG_TITLE}
        description={BLOG_DESCRIPTION}
        path={BLOG_INDEX_PATH}
      />
      <SkipLink />
      <Navbar />

      <main id="main-content" tabIndex={-1} className="journal-page eng-grid-bg">
        <div className="eng-shell">
          <div className="eng-section-header">
            <div className="eng-section-meta">
              <span className="eng-section-index">Journal ·</span>
              <span>{blogs.length} Articles</span>
            </div>
            <h1 className="eng-section-title">
              Notes From the Engineering Floor.
            </h1>
            <p className="eng-section-subtitle">{BLOG_DESCRIPTION}</p>
          </div>

          {/* Search, Sort & Category Controls */}
          <div className="journal-controls">
            <div className="journal-input-wrap">
              <Search size={15} className="journal-input-icon" aria-hidden="true" />
              <input
                type="text"
                className="journal-input"
                placeholder="Search articles, topics, or tools..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search blog articles"
              />
            </div>

            <div className="journal-input-wrap">
              <SortDesc size={15} className="journal-input-icon" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="journal-select"
                aria-label="Sort blogs"
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="read-asc">Shortest Read</option>
                <option value="read-desc">Longest Read</option>
                <option value="title-asc">Title (A-Z)</option>
                <option value="title-desc">Title (Z-A)</option>
              </select>
            </div>

            <div className="journal-input-wrap">
              <Filter size={15} className="journal-input-icon" aria-hidden="true" />
              <select
                value={activeTag}
                onChange={(e) => setActiveTag(e.target.value)}
                className="journal-select"
                aria-label="Filter by category"
              >
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>
                    Category: {tag}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="sr-only" role="status" aria-live="polite">
            Showing {filteredAndSortedBlogs.length} of {blogs.length} articles.
          </p>

          <div className="journal-list">
            {filteredAndSortedBlogs.length > 0 ? (
              filteredAndSortedBlogs.map((blog) => (
                <Link
                  to={postPath(blog.slug)}
                  className="journal-row"
                  key={blog.id}
                >
                  <div className="journal-meta-col">
                    <span className="journal-tag">{blog.tag}</span>
                    <time dateTime={toDateTime(blog.date)}>{blog.date}</time>
                  </div>

                  <div>
                    <h2 className="journal-row-title">{blog.title}</h2>
                    <p className="journal-row-excerpt">{blog.excerpt}</p>
                  </div>

                  <div className="journal-read-time">
                    <BookOpen size={14} color="#38BDF8" aria-hidden="true" />
                    <span>{blog.read_time} min read</span>
                  </div>

                  <span className="journal-arrow">
                    <span>Read Article</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </Link>
              ))
            ) : (
              <div className="journal-empty">
                No articles matched your query.
              </div>
            )}
          </div>

          <ShareBar
            title={BLOG_TITLE}
            description={BLOG_DESCRIPTION}
            url={absoluteUrl(BLOG_INDEX_PATH)}
            label="Share the Engineering Journal"
            permalinkLabel="Engineering Journal permalink"
            variant="card"
          />
        </div>
      </main>

      <Footer />
    </>
  );
};

export default BlogList;
