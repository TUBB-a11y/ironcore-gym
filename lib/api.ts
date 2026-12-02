import { getAccessToken } from "./auth";
import { CONFIG } from "./config";

interface ApiRequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

async function executeRequest(
  url: string,
  options: ApiRequestOptions
): Promise<Response> {
  const { requiresAuth = false, headers, ...restOptions } = options;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (requiresAuth) {
    const token = getAccessToken();
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  return fetch(url, {
    ...restOptions,
    headers: requestHeaders,
  });
}

export async function apiClient<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const primaryUrl = `${CONFIG.API_BASE_URL}${endpoint}`;
  let response = await executeRequest(primaryUrl, options);

  // Automatic fallback if backend uses singular /trainer instead of /trainers (or vice versa)
  if (response.status === 404 && endpoint.startsWith("/trainers")) {
    const fallbackEndpoint = endpoint.replace(/^\/trainers/, "/trainer");
    response = await executeRequest(
      `${CONFIG.API_BASE_URL}${fallbackEndpoint}`,
      options
    );
  } else if (response.status === 404 && endpoint.startsWith("/trainer")) {
    const fallbackEndpoint = endpoint.replace(/^\/trainer/, "/trainers");
    response = await executeRequest(
      `${CONFIG.API_BASE_URL}${fallbackEndpoint}`,
      options
    );
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType && contentType.includes("application/json");
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorMessage =
      (isJson && (data?.message || data?.error)) ||
      (typeof data === "string" && data) ||
      `Request failed with status ${response.status}`;

    throw new Error(
      Array.isArray(errorMessage) ? errorMessage.join(", ") : errorMessage
    );
  }

  return data as T;
}