import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Portfolio render error:", error, info?.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main
        id="main-content"
        tabIndex={-1}
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "2rem",
          background: "#080B12",
          color: "#F1F5F9",
          fontFamily:
            '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <div style={{ maxWidth: "34rem" }}>
          <p
            style={{
              margin: "0 0 0.75rem",
              fontFamily:
                '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: "0.72rem",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#38BDF8",
            }}
          >
            Runtime fault
          </p>
          <h1
            style={{
              margin: "0 0 0.9rem",
              fontSize: "clamp(1.8rem, 4vw, 2.6rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1.1,
            }}
          >
            Something failed to render.
          </h1>
          <p style={{ margin: "0 0 1.5rem", color: "#94A3B8", lineHeight: 1.7 }}>
            The page hit an unexpected error. Reloading usually restores the
            latest working build.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: "0.72rem 1.35rem",
                border: "1px solid #38BDF8",
                background: "#38BDF8",
                color: "#05080F",
                fontFamily:
                  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
            <a
              href="/"
              style={{
                padding: "0.72rem 1.35rem",
                border: "1px solid rgba(148, 163, 184, 0.24)",
                color: "#F1F5F9",
                fontFamily:
                  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: "0.8rem",
                textDecoration: "none",
              }}
            >
              Back to home
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
