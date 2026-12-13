import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Share2, Smartphone } from "lucide-react";
import { copyToClipboard } from "../../utils/clipboard";

const COPY_EVENT = "portfolio:share-link-copied";

const BRAND_PATHS = {
  facebook: [
    "M16 8.049c0-4.446-3.582-8.05-8-8.05C3.58 0-.002 3.603-.002 8.05c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951",
  ],
  linkedin: [
    "M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z",
  ],
  x: [
    "M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865z",
  ],
  whatsapp: [
    "M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232",
  ],
  telegram: [
    "M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.01.868-.32 3.269-2.206 3.374-2.23c.05-.012.12-.026.166.016s.042.12.037.141c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.092.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09",
  ],
  reddit: [
    "M6.167 8a.83.83 0 0 0-.83.83c0 .459.372.84.83.831a.831.831 0 0 0 0-1.661m1.843 3.647c.315 0 1.403-.038 1.976-.611a.23.23 0 0 0 0-.306.213.213 0 0 0-.306 0c-.353.363-1.126.487-1.67.487-.545 0-1.308-.124-1.671-.487a.213.213 0 0 0-.306 0 .213.213 0 0 0 0 .306c.564.563 1.652.61 1.977.61zm.992-2.807c0 .458.373.83.831.83s.83-.381.83-.83a.831.831 0 0 0-1.66 0z",
    "M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.828-1.165c-.315 0-.602.124-.812.325-.801-.573-1.9-.945-3.121-.993l.534-2.501 1.738.372a.83.83 0 1 0 .83-.869.83.83 0 0 0-.744.468l-1.938-.41a.2.2 0 0 0-.153.028.2.2 0 0 0-.086.134l-.592 2.788c-1.24.038-2.358.41-3.17.992-.21-.2-.496-.324-.81-.324a1.163 1.163 0 0 0-.478 2.224q-.03.17-.029.353c0 1.795 2.091 3.256 4.669 3.256s4.668-1.451 4.668-3.256c0-.114-.01-.238-.029-.353.401-.181.688-.592.688-1.069 0-.65-.525-1.165-1.165-1.165",
  ],
  email: [
    "M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v.217l7 4.2 7-4.2V4a1 1 0 0 0-1-1zm13 2.383-4.708 2.825L15 11.105zm-.034 6.876-5.64-3.471L8 9.583l-1.326-.795-5.64 3.47A1 1 0 0 0 2 13h12a1 1 0 0 0 .966-.741M1 11.105l4.708-2.897L1 5.383z",
  ],
};

function BrandIcon({ name }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {BRAND_PATHS[name].map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

const NETWORKS = [
  {
    id: "facebook",
    label: "Facebook",
    accent: "#1877F2",
    glow: "rgba(24, 119, 242, 0.14)",
    build: (url) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    id: "linkedin",
    label: "LinkedIn",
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
    accent: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.14)",
    build: (url, title, description) =>
      `mailto:?subject=${encodeURIComponent(
        title
      )}&body=${encodeURIComponent(`${description}\n\n${url}`)}`,
  },
];

const isMobileDevice = () => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(pointer: coarse)").matches) return true;
  return /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(
    navigator.userAgent
  );
};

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
  const [url, setUrl] = useState(
    canonicalUrl ||
      (typeof window === "undefined" ? "" : window.location.href)
  );
  const [copied, setCopied] = useState(false);
  const [canNativeShare] = useState(
    () =>
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
  );
  const [isMobile] = useState(isMobileDevice);
  const resetTimer = useRef(null);

  useEffect(() => {
    setUrl(canonicalUrl || window.location.href);
  }, [canonicalUrl]);

  useEffect(() => {
    const markCopied = () => {
      setCopied(true);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
    };

    // Keep the strip and card instances in sync on a single article page.
    window.addEventListener(COPY_EVENT, markCopied);

    return () => {
      window.removeEventListener(COPY_EVENT, markCopied);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const handleCopy = async () => {
    const success = await copyToClipboard(url);
    if (!success) return;

    setCopied(true);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
    window.dispatchEvent(new Event(COPY_EVENT));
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
            <BrandIcon name={network.id} />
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

      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Link copied to clipboard" : ""}
      </span>
    </section>
  );
};

export default ShareBar;
