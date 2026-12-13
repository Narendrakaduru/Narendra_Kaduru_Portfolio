import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "@dr.pogodin/react-helmet";
import { ArrowRight, BookOpen, Filter, Search, SortDesc } from "lucide-react";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import blogs from "./posts.js";
import ShareBar from "./ShareBar";
import {
  BLOG_INDEX_DESCRIPTION,
  BLOG_INDEX_TITLE,
  SITE_NAME,
  SITE_URL,
  SOCIAL_IMAGE_HEIGHT,
  SOCIAL_IMAGE_URL,
  SOCIAL_IMAGE_WIDTH,
} from "../../config/site";
import { toISODate } from "../../utils/date";
import "./Blog.css";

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
      if (sortBy === "date-desc") return new Date(b.date) - new Date(a.date);
      if (sortBy === "date-asc") return new Date(a.date) - new Date(b.date);
      if (sortBy === "read-asc") return parseInt(a.read_time, 10) - parseInt(b.read_time, 10);
      if (sortBy === "read-desc") return parseInt(b.read_time, 10) - parseInt(a.read_time, 10);
      if (sortBy === "title-asc") return a.title.localeCompare(b.title);
      if (sortBy === "title-desc") return b.title.localeCompare(a.title);
      return 0;
    });

  return (
    <>
      <Helmet>
        <title>{BLOG_INDEX_TITLE}</title>
        <meta name="description" content={BLOG_INDEX_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/blogs`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:title" content={BLOG_INDEX_TITLE} />
        <meta property="og:description" content={BLOG_INDEX_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/blogs`} />
        <meta property="og:image" content={SOCIAL_IMAGE_URL} />
        <meta property="og:image:alt" content={BLOG_INDEX_TITLE} />
        <meta property="og:image:width" content={SOCIAL_IMAGE_WIDTH} />
        <meta property="og:image:height" content={SOCIAL_IMAGE_HEIGHT} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={BLOG_INDEX_TITLE} />
        <meta name="twitter:description" content={BLOG_INDEX_DESCRIPTION} />
        <meta name="twitter:image" content={SOCIAL_IMAGE_URL} />
        <meta name="twitter:image:alt" content={BLOG_INDEX_TITLE} />
      </Helmet>

      <a href="#main-content" className="sr-only-focusable">
        Skip to main content
      </a>
      <Navbar />

      <main id="main-content" className="journal-page eng-grid-bg">
        <div className="eng-shell">
          <div className="eng-section-header">
            <div className="eng-section-meta">
              <span className="eng-section-index">Journal ·</span>
              <span>{blogs.length} Articles</span>
            </div>
            <h1 className="eng-section-title">
              Notes From the Engineering Floor.
            </h1>
            <p className="eng-section-subtitle">
              Practical guides on Ansible automation, Vagrant infrastructure labs,
              Linux networking, YAML, Docker workflows, and performance optimization.
            </p>
          </div>

          {/* Search, Sort & Category Controls */}
          <div className="journal-controls">
            <div className="journal-input-wrap">
              <Search size={15} className="journal-input-icon" />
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
              <SortDesc size={15} className="journal-input-icon" />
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
              <Filter size={15} className="journal-input-icon" />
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
            {filteredAndSortedBlogs.length} article
            {filteredAndSortedBlogs.length === 1 ? "" : "s"} match the current
            search and filters.
          </p>

          <div className="journal-list">
            {filteredAndSortedBlogs.length > 0 ? (
              filteredAndSortedBlogs.map((blog) => (
                <Link
                  to={`/blog/${blog.slug}`}
                  className="journal-row"
                  key={blog.id}
                >
                  <div className="journal-meta-col">
                    <span className="journal-tag">{blog.tag}</span>
                    <time dateTime={toISODate(blog.date)}>{blog.date}</time>
                  </div>

                  <div>
                    <h2 className="journal-row-title">{blog.title}</h2>
                    <p className="journal-row-excerpt">{blog.excerpt}</p>
                  </div>

                  <div className="journal-read-time">
                    <BookOpen size={14} color="#38BDF8" />
                    <span>{blog.read_time} min read</span>
                  </div>

                  <span className="journal-arrow">
                    <span>Read Article</span>
                    <ArrowRight size={14} />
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
            title={BLOG_INDEX_TITLE}
            description={BLOG_INDEX_DESCRIPTION}
            url={`${SITE_URL}/blogs`}
            label="Share the Engineering Journal"
            variant="card"
          />
        </div>
      </main>

      <Footer />
    </>
  );
};

export default BlogList;
