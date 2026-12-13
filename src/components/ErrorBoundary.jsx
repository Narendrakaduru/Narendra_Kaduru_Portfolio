import { Component } from "react";

/**
 * App-level error boundary. Keeps a render failure from turning the whole
 * portfolio into a blank screen.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled render error:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "2rem",
            textAlign: "center",
            background: "#080B12",
            color: "#F1F5F9",
            fontFamily: "var(--font-mono)",
          }}
        >
          <p style={{ color: "#F59E0B", fontSize: "0.75rem", letterSpacing: "0.12em" }}>
            [ERR] RUNTIME FAULT
          </p>
          <h1 style={{ margin: 0, fontSize: "1.5rem" }}>
            Something went wrong while rendering this page.
          </h1>
          <p style={{ margin: 0, maxWidth: "52ch", color: "#94A3B8", fontSize: "0.9rem" }}>
            Reload the page to restart the application. If the problem persists,
            reach out at{" "}
            <a href="mailto:kadurunarendra@gmail.com" style={{ color: "#38BDF8" }}>
              kadurunarendra@gmail.com
            </a>
            .
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="eng-btn eng-btn--primary"
            style={{ marginTop: "0.5rem" }}
          >
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
