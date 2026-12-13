import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Share2, Smartphone } from "lucide-react";

const NETWORKS = [
  {
    id: "facebook",
    label: "Facebook",
    icon: "bi-facebook",
    accent: "#1877F2",
    glow: "rgba(24, 119, 242, 0.14)",
    build: (url, title) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        url
      )}&quote=${encodeURIComponent(title)}`,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: "bi-linkedin",
    accent: "#0A66C2",
    glow: "rgba(10, 102, 194, 0.16)",
    build: (url) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
        url
      )}`,
  },
  {
    id: "x",
    label: "X (Twitter)",
    icon: "bi-twitter-x",
    accent: "#E7E9EA",
    glow: "rgba(231, 233, 234, 0.12)",
    build: (url, title) =>
      `https://x.com/intent/post?text=${encodeURIComponent(
        title
      )}&url=${encodeURIComponent(url)}`,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    icon: "bi-whatsapp",
    accent: "#25D366",
    glow: "rgba(37, 211, 102, 0.14)",
    build: (url, title, _description, { mobile }) => {
      const message = encodeURIComponent(`${title} — ${url}`);
      return mobile
        ? `https://wa.me/?text=${message}`
        : `https://web.whatsapp.com/send?text=${message}`;
    },
  },
  {
    id: "telegram",
    label: "Telegram",
    icon: "bi-telegram",
    accent: "#26A5E4",
    glow: "rgba(38, 165, 228, 0.14)",
    build: (url, title, _description, { mobile }) => {
      if (mobile) {
        return `https://t.me/share/url?url=${encodeURIComponent(
          url
        )}&text=${encodeURIComponent(title)}`;
      }
      const tgaddr = encodeURIComponent(`tg://msg_url?url=${url}&text=${title}`);
      return `https://web.telegram.org/a/#?tgaddr=${tgaddr}`;
    },
  },
  {
    id: "reddit",
    label: "Reddit",
    icon: "bi-reddit",
    accent: "#FF4500",
    glow: "rgba(255, 69, 0, 0.14)",
    build: (url, title) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(
        url
      )}&title=${encodeURIComponent(title)}`,
  },
  {
    id: "email",
    label: "Email",
    icon: "bi-envelope",
    accent: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.14)",
    build: (url, title, description) =>
      `mailto:?subject=${encodeURIComponent(
        title
      )}&body=${encodeURIComponent(`${description}\n\n${url}`)}`,
  },
];

const isMobileDevice = () =>
  typeof navigator !== "undefined" &&
  /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(
    navigator.userAgent
  );

async function copyToClipboard(value) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }

  try {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
}

/**
 * Share controls for journal articles.
 * variant="strip" renders a compact inline toolbar,
 * variant="card" renders a bordered panel with a copyable permalink.
 */
const ShareBar = ({
  title,
  description = "",
  label = "Share this article",
  variant = "card",
  url: canonicalUrl,
}) => {
  const [url, setUrl] = useState(() =>
    canonicalUrl
      ? canonicalUrl
      : typeof window === "undefined"
        ? ""
        : window.location.href
  );
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const resetTimer = useRef(null);

  useEffect(() => {
    setUrl(canonicalUrl || window.location.href);
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
    setIsMobile(isMobileDevice());

    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, [title, canonicalUrl]);

  const handleCopy = async () => {
    const success = await copyToClipboard(url);
    if (!success) return;

    setCopied(true);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, text: description, url });
    } catch {
      // The user dismissed the native share sheet — nothing to do.
    }
  };

  return (
    <section
      className={`post-share post-share--${variant}`}
      aria-label={label}
    >
      <div className="post-share-heading">
        <span className="post-share-kicker">
          <Share2 size={13} aria-hidden="true" />
          Share
        </span>

        {variant === "card" && (
          <div>
            <h2 className="post-share-title">{label}</h2>
            {description && <p className="post-share-sub">{description}</p>}
          </div>
        )}
      </div>

      <div className="post-share-actions">
        {NETWORKS.map((network) => (
          <a
            key={network.id}
            className="post-share-btn"
            href={network.build(url, title, description, { mobile: isMobile })}
            target={network.id === "email" ? undefined : "_blank"}
            rel="noopener noreferrer"
            aria-label={`Share on ${network.label}`}
            title={`Share on ${network.label}`}
            style={{
              "--share-accent": network.accent,
              "--share-glow": network.glow,
            }}
          >
            <i className={`bi ${network.icon}`} aria-hidden="true" />
          </a>
        ))}

        <span className="post-share-divider" aria-hidden="true" />

        <button
          type="button"
          className={`post-share-btn post-share-btn--copy${
            copied ? " is-copied" : ""
          }`}
          onClick={handleCopy}
          aria-label={copied ? "Link copied" : "Copy article link"}
          title={copied ? "Copied!" : "Copy link"}
        >
          {copied ? <Check size={15} /> : <Link2 size={15} />}
        </button>

        {canNativeShare && (
          <button
            type="button"
            className="post-share-btn post-share-btn--native"
            onClick={handleNativeShare}
            aria-label="Share via more apps"
            title="More apps"
          >
            <Smartphone size={15} />
          </button>
        )}
      </div>

      {variant === "card" && (
        <div className="post-share-permalink">
          <span className="post-share-permalink-icon" aria-hidden="true">
            <Link2 size={13} />
          </span>
          <input
            type="text"
            value={url}
            readOnly
            aria-label="Article permalink"
            onFocus={(event) => event.target.select()}
          />
          <button
            type="button"
            className={`post-share-copy-btn${copied ? " is-copied" : ""}`}
            onClick={handleCopy}
          >
            {copied ? (
              <>
                <Check size={13} /> Copied
              </>
            ) : (
              <>
                <Copy size={13} /> Copy link
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
};

export default ShareBar;
