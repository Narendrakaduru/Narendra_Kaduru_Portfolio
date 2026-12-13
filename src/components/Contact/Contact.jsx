import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { ArrowUpRight, Send, Terminal } from "lucide-react";
import "./Contact.css";

const EMAILJS_SERVICE_ID =
  import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_8ei1rhg";
const EMAILJS_TEMPLATE_ID =
  import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_wtpf6hn";
const EMAILJS_PUBLIC_KEY =
  import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "FF_ZQCa33pdeMrO0s";

const MIN_FILL_TIME_MS = 2500;
const SUBMIT_COOLDOWN_MS = 60_000;
const CONTACT_COOLDOWN_KEY = "portfolio:contact-last-submit";

const TERMINAL_LINES = [
  "$ git status",
  "On branch production",
  "Your next deployment starts here.",
];

export default function Contact() {
  const formRef = useRef(null);
  const formReadyAt = useRef(Date.now());
  const [sending, setSending] = useState(false);
  const [replyEmail, setReplyEmail] = useState("");
  const [status, setStatus] = useState(null); // { type: 'ok' | 'err', text: string }
  const [visibleLineCount, setVisibleLineCount] = useState(1);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setVisibleLineCount(TERMINAL_LINES.length);
      return undefined;
    }

    const id = setInterval(() => {
      setVisibleLineCount((prev) =>
        prev >= TERMINAL_LINES.length ? 1 : prev + 1
      );
    }, 1700);

    return () => clearInterval(id);
  }, []);

  const sendEmail = (e) => {
    e.preventDefault();
    if (sending) return;

    const form = e.target;
    const honeypot = form.elements.namedItem("website");
    if (honeypot && honeypot.value) {
      // Silently accept bot submissions without calling EmailJS.
      setStatus({
        type: "ok",
        text: "[200 OK] Message dispatched successfully. I will respond shortly.",
      });
      form.reset();
      setReplyEmail("");
      return;
    }

    if (Date.now() - formReadyAt.current < MIN_FILL_TIME_MS) {
      setStatus({
        type: "err",
        text: "[ERR] Please take a moment to complete the form before sending.",
      });
      return;
    }

    let lastSubmit = 0;
    try {
      lastSubmit = Number(window.localStorage.getItem(CONTACT_COOLDOWN_KEY)) || 0;
    } catch {
      lastSubmit = 0;
    }
    if (Date.now() - lastSubmit < SUBMIT_COOLDOWN_MS) {
      setStatus({
        type: "err",
        text: "[ERR] A message was just sent. Please wait a minute before trying again.",
      });
      return;
    }

    setSending(true);
    setStatus(null);

    emailjs
      .sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, formRef.current, {
        publicKey: EMAILJS_PUBLIC_KEY,
      })
      .then(
        () => {
          setSending(false);
          setStatus({
            type: "ok",
            text: "[200 OK] Message dispatched successfully. I will respond shortly.",
          });
          form.reset();
          setReplyEmail("");
          formReadyAt.current = Date.now();
          try {
            window.localStorage.setItem(CONTACT_COOLDOWN_KEY, String(Date.now()));
          } catch {
            // Storage can be unavailable in private browsing modes.
          }
        },
        (error) => {
          console.error(error?.text || error);
          setSending(false);
          setStatus({
            type: "err",
            text: "[ERR] Transmission failed. Please email kadurunarendra@gmail.com directly.",
          });
        }
      );
  };

  return (
    <section
      className="eng-section eng-section--void"
      id="contact"
      aria-labelledby="contact-heading"
    >
      <div className="eng-shell">
        <div className="eng-section-header">
          <div className="eng-section-meta">
            <span className="eng-section-index">13 ·</span>
            <span>Contact</span>
          </div>
          <h2 id="contact-heading" className="eng-section-title">
            Let&apos;s Build Something Reliable.
          </h2>
          <p className="eng-section-subtitle">
            Interested in DevOps engineering, cloud infrastructure, CI/CD automation,
            and building reliable delivery systems? Let&apos;s connect.
          </p>
        </div>

        <div className="contact-grid">
          {/* Left: Direct Channels + Animated Terminal Ending */}
          <div>
            <div className="contact-channels">
              <div className="contact-channel-row">
                <span className="contact-channel-label">Email</span>
                <div className="contact-channel-values">
                  <a href="mailto:kadurunarendra@gmail.com">kadurunarendra@gmail.com</a>
                  <a href="mailto:nanidevops999@gmail.com">nanidevops999@gmail.com</a>
                </div>
              </div>

              <div className="contact-channel-row">
                <span className="contact-channel-label">Phone</span>
                <div className="contact-channel-values">
                  <a href="tel:+918686768685">+91 8686768685</a>
                  <a href="tel:+919398443021">+91 9398443021</a>
                </div>
              </div>

              <div className="contact-channel-row">
                <span className="contact-channel-label">Location</span>
                <div className="contact-channel-values">
                  <span>Parameshwari Nagar, Mulapet, Nellore</span>
                  <span>Andhra Pradesh, India 524001</span>
                </div>
              </div>
            </div>

            <div className="contact-social-strip">
              <a
                href="https://www.linkedin.com/in/narendra-kaduru-9b3a49241/"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <span>LinkedIn</span>
                <ArrowUpRight size={13} />
              </a>
              <a
                href="https://github.com/Narendrakaduru"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <span>GitHub</span>
                <ArrowUpRight size={13} />
              </a>
              <a
                href="https://www.instagram.com/narendra_kaduru/"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <span>Instagram</span>
                <ArrowUpRight size={13} />
              </a>
              <a
                href="https://codepen.io/Narendrakaduru"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-social-link"
              >
                <span>CodePen</span>
                <ArrowUpRight size={13} />
              </a>
            </div>

            <div className="eng-terminal">
              <div className="eng-terminal-bar">
                <span>git status</span>
                <Terminal size={13} />
              </div>
              <div className="eng-terminal-body" style={{ minHeight: "98px" }}>
                {TERMINAL_LINES.slice(0, visibleLineCount).map((line, i) => (
                  <div
                    key={line}
                    style={{
                      color:
                        i === 0
                          ? "#38BDF8"
                          : i === 1
                          ? "#22C55E"
                          : "#F1F5F9",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Direct Transmission Form */}
          <div className="contact-form-panel">
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                letterSpacing: "0.12em",
                color: "#38BDF8",
                marginBottom: "1rem",
              }}
            >
              Send a Message
            </div>

            <form ref={formRef} onSubmit={sendEmail}>
              <div className="contact-field">
                <label className="contact-label" htmlFor="name">
                  Name
                </label>
                <input
                  type="text"
                  className="contact-input"
                  id="name"
                  name="name"
                  placeholder="Your Name"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="contact-field">
                <label className="contact-label" htmlFor="email">
                  Email
                </label>
                <input
                  type="email"
                  className="contact-input"
                  id="email"
                  name="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  value={replyEmail}
                  onChange={(e) => setReplyEmail(e.target.value)}
                  required
                />
              </div>

              <div className="contact-field">
                <label className="contact-label" htmlFor="subject">
                  Subject
                </label>
                <input
                  type="text"
                  className="contact-input"
                  id="subject"
                  name="subject"
                  placeholder="DevOps / CI/CD / Cloud Inquiry"
                  required
                />
              </div>

              <div className="contact-field">
                <label className="contact-label" htmlFor="message">
                  Message
                </label>
                <textarea
                  className="contact-textarea"
                  id="message"
                  rows="4"
                  name="message"
                  placeholder="Tell me about your infrastructure, pipeline, or engineering goals..."
                  required
                />
              </div>

              <input type="hidden" name="reply_to" value={replyEmail} />

              <div className="contact-honeypot" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  type="text"
                  id="website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <button
                type="submit"
                className="eng-btn eng-btn--primary"
                disabled={sending}
              >
                <Send size={14} />
                <span>{sending ? "Dispatching..." : "Send Message"}</span>
              </button>

              {status && (
                <div
                  className={`contact-status-msg contact-status-msg--${status.type}`}
                  role={status.type === "err" ? "alert" : "status"}
                  aria-live={status.type === "err" ? "assertive" : "polite"}
                >
                  {status.text}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
