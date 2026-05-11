export type User = {
  id: number;
  name: string;
  email: string;
  auth_provider?: string | null;
  avatar_url?: string | null;
  can_access_dashboard?: boolean;
  two_factor_enabled?: boolean;
};

export type Article = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  image_path?: string | null;
  image_url?: string | null;
  created_at: string;
  updated_at: string;
  author?: User;
};

export type SitePage = {
  id: number;
  name: string;
  slug: string;
  nav_label: string;
  title: string;
  meta_description?: string | null;
  content_html: string;
  custom_css?: string | null;
  is_published: boolean;
  show_in_header: boolean;
  show_in_footer: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: number;
  article_id: number;
  user_id: number;
  body: string;
  created_at: string;
  updated_at: string;
  author?: User;
  article?: Pick<Article, "id" | "title">;
};

export type ContactMessage = {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  updated_at: string;
};

export type SiteAsset = {
  id: number;
  uploaded_by: number;
  title: string;
  original_name: string;
  storage_path: string;
  public_url: string;
  mime_type: string;
  extension: string;
  size_bytes: number;
  asset_type: "images" | "videos" | "documents";
  created_at: string;
  updated_at: string;
  uploader?: Pick<User, "id" | "name" | "email">;
};

export type AnalyticsOverview = {
  total_views: number;
  unique_visitors: number;
  views_last_7_days: number;
  unique_visitors_last_7_days: number;
  views_last_30_days: number;
};

export type AnalyticsTopPage = {
  page_type: string;
  page_key: string;
  page_title?: string | null;
  path: string;
  views: number;
  unique_visitors: number;
  last_viewed_at?: string | null;
};

export type AnalyticsDailyView = {
  day: string;
  views: number;
  unique_visitors: number;
};

export type AnalyticsReferrer = {
  referrer: string;
  views: number;
};

export type AnalyticsLocation = {
  country?: string | null;
  state?: string | null;
  city?: string | null;
  views: number;
  unique_visitors: number;
};

export type AnalyticsDeviceBreakdown = {
  device_type?: string | null;
  views: number;
  unique_visitors: number;
};

export type GoogleAnalyticsOverview = {
  views_last_30_days: number;
  sessions_last_30_days: number;
  users_last_30_days: number;
  new_users_last_30_days: number;
};

export type GoogleAnalyticsPage = {
  page_title: string;
  path: string;
  views: number;
  unique_visitors: number;
};

export type GoogleAnalyticsSummary = {
  overview: GoogleAnalyticsOverview;
  daily_views: AnalyticsDailyView[];
  top_pages: GoogleAnalyticsPage[];
  top_locations: AnalyticsLocation[];
};

export type AnalyticsSummary = {
  overview: AnalyticsOverview;
  top_pages: AnalyticsTopPage[];
  daily_views: AnalyticsDailyView[];
  top_referrers: AnalyticsReferrer[];
  top_locations: AnalyticsLocation[];
  device_breakdown: AnalyticsDeviceBreakdown[];
  google_analytics?: GoogleAnalyticsSummary | null;
};

export const API_URL =
  import.meta.env.VITE_API_URL ??
  (typeof window !== "undefined" ? `${window.location.origin}/api` : "/api");

export const defaultArticleForm = {
  title: "",
  content: "",
};

export const defaultSitePageForm = {
  name: "",
  slug: "",
  nav_label: "",
  title: "",
  meta_description: "",
  content_html: "",
  custom_css: "",
  is_published: true,
  show_in_header: false,
  show_in_footer: false,
  sort_order: 100,
};

export function buildSitePagePath(slug: string) {
  if (slug === "home") return "/";
  if (slug === "sobre") return "/sobre";
  if (slug === "youtube") return "/youtube";
  return `/paginas/${slug}`;
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Não foi possível concluir a operação.";
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers ?? {}),
    },
  });

  const contentType = response.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const validationError = data?.errors
      ? Object.values<string[]>(data.errors).flat().join(" ")
      : undefined;

    throw new Error(validationError || data?.message || "Erro ao acessar a API.");
  }

  return data as T;
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
