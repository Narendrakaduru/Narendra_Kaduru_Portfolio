import { Helmet } from "@dr.pogodin/react-helmet";
import {
  SITE_NAME,
  SITE_URL,
  SOCIAL_PREVIEW_HEIGHT,
  SOCIAL_PREVIEW_IMAGE,
  SOCIAL_PREVIEW_WIDTH,
  absoluteUrl,
} from "../config/site";

const Seo = ({
  title,
  description,
  path = "/",
  image = SOCIAL_PREVIEW_IMAGE,
  imageAlt,
  imageWidth,
  imageHeight,
  type = "website",
  noindex = false,
  article = null,
}) => {
  const canonicalUrl = absoluteUrl(path);
  const imageUrl = absoluteUrl(image);
  const resolvedImageAlt = imageAlt || title;
  const resolvedWidth =
    imageWidth ??
    (image === SOCIAL_PREVIEW_IMAGE ? SOCIAL_PREVIEW_WIDTH : undefined);
  const resolvedHeight =
    imageHeight ??
    (image === SOCIAL_PREVIEW_IMAGE ? SOCIAL_PREVIEW_HEIGHT : undefined);

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta
        name="robots"
        content={noindex ? "noindex, nofollow" : "index, follow"}
      />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={resolvedImageAlt} />
      {resolvedWidth && (
        <meta property="og:image:width" content={String(resolvedWidth)} />
      )}
      {resolvedHeight && (
        <meta property="og:image:height" content={String(resolvedHeight)} />
      )}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={resolvedImageAlt} />

      {article && (
        <>
          <meta
            property="article:published_time"
            content={article.publishedTime}
          />
          <meta
            property="article:author"
            content={article.author || SITE_NAME}
          />
          {article.section && (
            <meta property="article:section" content={article.section} />
          )}
        </>
      )}

      <meta name="theme-color" content="#080B12" />
      <link rel="sitemap" type="application/xml" href={`${SITE_URL}/sitemap.xml`} />
    </Helmet>
  );
};

export default Seo;
