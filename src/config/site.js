// Single source of truth for canonical URLs and site-wide metadata.
// Used by React components, the Vite HTML transform, and build scripts.
export const SITE_URL = "https://narendra-kaduru.netlify.app";
export const SITE_NAME = "Narendra Kaduru";
export const SITE_ROLE = "Senior Software Engineer · DevOps, Cloud & DevSecOps";
export const SITE_TITLE =
  "Narendra Kaduru | DevOps, Cloud & DevSecOps Engineer";
export const SITE_DESCRIPTION =
  "Senior Software Engineer & DevOps Architect building reliable delivery pipelines, automated infrastructure, DevSecOps gates, and Kubernetes platforms.";
export const BLOG_INDEX_TITLE =
  "Notes From the Engineering Floor | Narendra Kaduru";
export const BLOG_INDEX_DESCRIPTION =
  "Practical guides on Ansible automation, Vagrant infrastructure labs, Linux networking, YAML, Docker workflows, and performance optimization.";

// Social preview artwork is exported at the 1200x630 Open Graph aspect ratio.
export const SOCIAL_IMAGE_PATH = "/preview_v1.0.7.png";
export const SOCIAL_IMAGE_WIDTH = 1200;
export const SOCIAL_IMAGE_HEIGHT = 630;
export const SOCIAL_IMAGE_URL = `${SITE_URL}${SOCIAL_IMAGE_PATH}`;

export const GA_MEASUREMENT_ID = "G-ZJ4CDK2YX9";
