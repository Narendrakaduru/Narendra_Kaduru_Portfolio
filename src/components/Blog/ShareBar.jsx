import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Mail, Share2, Smartphone } from "lucide-react";
import { copyToClipboard } from "../../utils/clipboard";

const SHARE_COPY_EVENT = "nk:share-copied";

/* Inline brand glyphs (24x24 Simple Icons paths) avoid loading the ~134 KiB
   Bootstrap Icons font on every article and journal page. */
const BRAND_PATHS = {
  facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
  linkedin: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  whatsapp: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  telegram: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
  reddit: "M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z",
};

const NETWORKS = [
  {
    id: "facebook",
    label: "Facebook",
    icon: "facebook",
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
    icon: "linkedin",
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
    icon: "twitter-x",
    accent: "#191714",
    glow: "rgba(25,23,20, 0.10)",
    build: (url, title) =>
      `https://x.com/intent/post?text=${encodeURIComponent(
        title
      )}&url=${encodeURIComponent(url)}`,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    icon: "whatsapp",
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
    icon: "telegram",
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
    icon: "reddit",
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
    icon: "envelope",
    accent: "#85510f",
    glow: "rgba(133,81,15, 0.14)",
    build: (url, title, description) =>
      `mailto:?subject=${encodeURIComponent(
        title
      )}&body=${encodeURIComponent(`${description}\n\n${url}`)}`,
  },
];

const prefersCoarsePointer = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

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
  permalinkLabel = "Article permalink",
}) => {
  const [url, setUrl] = useState(() =>
    canonicalUrl
      ? canonicalUrl
      : typeof window === "undefined"
        ? ""
        : window.location.href
  );
  const [copied, setCopied] = useState(false);
  const [canNativeShare] = useState(
    () => typeof navigator !== "undefined" && typeof navigator.share === "function"
  );
  const [isMobile] = useState(prefersCoarsePointer);
  const resetTimer = useRef(null);

  useEffect(() => {
    setUrl(canonicalUrl || window.location.href);
  }, [canonicalUrl]);

  // Instances appear twice on an article (top strip + bottom card). Broadcast
  // copy success so both stay in sync.
  useEffect(() => {
    const onCopied = (event) => {
      if (event.detail?.url !== url) return;
      setCopied(true);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
    };

    window.addEventListener(SHARE_COPY_EVENT, onCopied);
    return () => {
      window.removeEventListener(SHARE_COPY_EVENT, onCopied);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, [url]);

  const handleCopy = async () => {
    const success = await copyToClipboard(url);
    if (!success) return;

    setCopied(true);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
    window.dispatchEvent(
      new CustomEvent(SHARE_COPY_EVENT, { detail: { url } })
    );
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
            {network.id === "email" ? (
              <Mail size={16} aria-hidden="true" />
            ) : (
              <svg
                className="post-share-brand-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d={BRAND_PATHS[network.id]} />
              </svg>
            )}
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
            aria-label={permalinkLabel}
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

      {variant === "card" && (
        <span className="sr-only" role="status" aria-live="polite">
          {copied ? "Link copied to clipboard" : ""}
        </span>
      )}
    </section>
  );
};

export default ShareBar;
