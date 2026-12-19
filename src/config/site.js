export const SITE_URL = "https://narendra-kaduru.netlify.app";
export const SITE_NAME = "Narendra Kaduru";
export const SITE_TITLE =
  "Narendra Kaduru | DevOps, Cloud & DevSecOps Engineer";
export const SITE_DESCRIPTION =
  "Senior Software Engineer & DevOps Architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms.";

// public/preview.png is the maintained 1200x630 Open Graph / social card.
export const SOCIAL_PREVIEW_IMAGE = "/preview.png";
export const SOCIAL_PREVIEW_WIDTH = 1200;
export const SOCIAL_PREVIEW_HEIGHT = 630;

export const ANALYTICS_ID = "G-ZJ4CDK2YX9";

export const EMAILJS_CONFIG = {
  serviceId: "service_8ei1rhg",
  templateId: "template_wtpf6hn",
  publicKey: "FF_ZQCa33pdeMrO0s",
};

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

// Netlify redirects /blogs and /blog/<slug> to their trailing-slash form, so
// the slash URL is the one canonical links, the sitemap and share links use.
export const BLOG_INDEX_PATH = "/blogs/";

export function postPath(slug) {
  return `/blog/${slug}/`;
}

export function postUrl(slug) {
  return absoluteUrl(postPath(slug));
}
