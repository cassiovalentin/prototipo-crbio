type SeoPayload = {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  imageUrl?: string | null;
  robots?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  jsonLd?: Record<string, unknown> | null;
};

const DEFAULT_SITE_NAME = "Estudante de TI";
const DEFAULT_DESCRIPTION = "Estudante de TI: artigos, publicacoes e painel editorial.";
const STRUCTURED_DATA_ID = "app-structured-data";

function buildAbsoluteUrl(path: string) {
  if (typeof window === "undefined") {
    return path;
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return new URL(path, window.location.origin).toString();
}

function upsertMetaByName(name: string, content: string) {
  if (typeof document === "undefined") {
    return;
  }

  let tag = document.querySelector(`meta[name="${name}"]`);

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

function upsertMetaByProperty(property: string, content: string) {
  if (typeof document === "undefined") {
    return;
  }

  let tag = document.querySelector(`meta[property="${property}"]`);

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("property", property);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

function upsertCanonical(url: string) {
  if (typeof document === "undefined") {
    return;
  }

  let link = document.querySelector('link[rel="canonical"]');

  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }

  link.setAttribute("href", url);
}

function upsertStructuredData(jsonLd: Record<string, unknown> | null) {
  if (typeof document === "undefined") {
    return;
  }

  const existing = document.getElementById(STRUCTURED_DATA_ID);

  if (!jsonLd) {
    existing?.remove();
    return;
  }

  const script = existing ?? document.createElement("script");
  script.id = STRUCTURED_DATA_ID;
  script.setAttribute("type", "application/ld+json");
  script.textContent = JSON.stringify(jsonLd);

  if (!existing) {
    document.head.appendChild(script);
  }
}

export function plainTextExcerpt(value: string, maxLength = 160) {
  const text = value
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}...`;
}

export function updateDocumentSeo({
  title,
  description,
  path,
  type = "website",
  imageUrl,
  robots = "index,follow",
  publishedTime,
  modifiedTime,
  author,
  jsonLd = null,
}: SeoPayload) {
  if (typeof document === "undefined") {
    return;
  }

  const canonicalUrl = buildAbsoluteUrl(path);
  const fallbackImage = buildAbsoluteUrl("/favicon.svg?v=2");
  const resolvedImage = buildAbsoluteUrl(imageUrl || fallbackImage);
  const normalizedDescription = description.trim() || DEFAULT_DESCRIPTION;

  document.title = title;

  upsertMetaByName("description", normalizedDescription);
  upsertMetaByName("robots", robots);
  upsertMetaByProperty("og:site_name", DEFAULT_SITE_NAME);
  upsertMetaByProperty("og:locale", "pt_BR");
  upsertMetaByProperty("og:title", title);
  upsertMetaByProperty("og:description", normalizedDescription);
  upsertMetaByProperty("og:type", type);
  upsertMetaByProperty("og:url", canonicalUrl);
  upsertMetaByProperty("og:image", resolvedImage);
  upsertMetaByName("twitter:card", imageUrl ? "summary_large_image" : "summary");
  upsertMetaByName("twitter:title", title);
  upsertMetaByName("twitter:description", normalizedDescription);
  upsertMetaByName("twitter:image", resolvedImage);

  if (author) {
    upsertMetaByName("author", author);
  }

  if (publishedTime) {
    upsertMetaByProperty("article:published_time", publishedTime);
  }

  if (modifiedTime) {
    upsertMetaByProperty("article:modified_time", modifiedTime);
  }

  upsertCanonical(canonicalUrl);
  upsertStructuredData(jsonLd);
}
