import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "@dr.pogodin/react-helmet";
import { ArrowRight, BookOpen, Filter, Search, SortDesc } from "lucide-react";
import Navbar from "../Navbar/Navbar";
import Footer from "../Footer/Footer";
import blogs from "./posts.js";
import ShareBar from "./ShareBar";
import "./Blog.css";

const SITE_URL = "https://narendra-kaduru.netlify.app";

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
        <title>Notes From the Engineering Floor | Narendra Kaduru</title>
        <meta
          name="description"
          content="Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization."
        />
        <link
          rel="canonical"
          href={`${SITE_URL}/blogs`}
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Narendra Kaduru" />
        <meta
          property="og:title"
          content="Notes From the Engineering Floor | Narendra Kaduru"
        />
        <meta
          property="og:description"
          content="Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization."
        />
        <meta property="og:url" content={`${SITE_URL}/blogs`} />
        <meta
          property="og:image"
          content={`${SITE_URL}/preview_v1.0.6.png`}
        />
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Notes From the Engineering Floor | Narendra Kaduru"
        />
        <meta
          name="twitter:description"
          content="Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization."
        />
        <meta
          name="twitter:image"
          content={`${SITE_URL}/preview_v1.0.6.png`}
        />
      </Helmet>
      <Navbar />

      <main className="journal-page eng-grid-bg">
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
                    <span>{blog.date}</span>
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
              <div style={{ padding: "3rem 0", fontFamily: "var(--font-mono)", color: "#94A3B8" }}>
                No articles matched your query.
              </div>
            )}
          </div>

          <ShareBar
            title="Notes From the Engineering Floor | Narendra Kaduru"
            description="Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization."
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
