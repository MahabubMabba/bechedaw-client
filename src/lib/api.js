import { authClient } from "./auth-client";

const PRODUCTION_API_URL = "https://bechedaw-server-five.vercel.app/api";

function normalizeApiBaseUrl(url) {
  const cleanUrl = (url || "").trim().replace(/\/+$/, "");
  if (!cleanUrl) return "";
  return cleanUrl.endsWith("/api") ? cleanUrl : `${cleanUrl}/api`;
}

function isLocalUrl(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

function getApiUrl() {
  if (typeof window !== "undefined") {
    const isLocalHost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocalHost) return "http://localhost:5000/api";
    const envUrl = normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
    if (envUrl && !isLocalUrl(envUrl)) return envUrl;
    return PRODUCTION_API_URL;
  }
  const envUrl = normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
  return envUrl || PRODUCTION_API_URL;
}

export function buildApiUrl(path) {
  const baseUrl = getApiUrl();
  const cleanPath = String(path || "").startsWith("/") ? String(path) : `/${String(path || "")}`;
  const pathWithoutApi = cleanPath === "/api" ? "" : cleanPath.replace(/^\/api(?=\/|$)/, "");
  return `${baseUrl}${pathWithoutApi}`;
}

export const API_URL = getApiUrl();

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.errors = data?.errors || [];
  }
}

// Better Auth JWTs are short-lived. Cache the current token until shortly before expiry.
let tokenCache = null;

export function clearTokenCache() {
  tokenCache = null;
}

function decodeExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : Date.now() + 5 * 60 * 1000;
  } catch {
    return Date.now() + 5 * 60 * 1000;
  }
}

export async function getAuthToken(force = false) {
  if (!force && tokenCache && tokenCache.expiresAt - 30_000 > Date.now()) return tokenCache.token;
  const { data, error } = await authClient.token();
  if (error || !data?.token) {
    clearTokenCache();
    throw new ApiError(error?.message || "Please sign in to continue.", 401);
  }
  tokenCache = { token: data.token, expiresAt: decodeExpiry(data.token) };
  return data.token;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 200) };
  }
}

/**
 * Authenticated request to the Express API.
 * Sends the Better Auth JWT in the Authorization header (never a role or price we expect the server to trust).
 */
export async function apiFetch(path, { method = "GET", body, headers = {}, auth = true, signal } = {}) {
  const requestHeaders = { ...headers };
  if (auth) requestHeaders.Authorization = `Bearer ${await getAuthToken()}`;
  let requestBody;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildApiUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Cannot reach the Bechedaw server. Check your connection and try again.", 0);
  }

  const data = await parseResponse(response);
  if (!response.ok) {
    if (response.status === 401 && auth) clearTokenCache();
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status, data);
  }
  return data;
}

/** Public (unauthenticated) request to the Express API. */
export async function publicFetch(path, { method = "GET", body, headers = {}, signal } = {}) {
  const requestHeaders = { ...headers };
  let requestBody;
  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(buildApiUrl(path), { method, headers: requestHeaders, body: requestBody, cache: "no-store", signal });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Cannot reach the Bechedaw server. Check your connection and try again.", 0);
  }
  const data = await parseResponse(response);
  if (!response.ok) throw new ApiError(data.message || `Request failed (${response.status})`, response.status, data);
  return data;
}

export async function uploadFile(file, type = "image") {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch(`/api/uploads?type=${encodeURIComponent(type)}`, { method: "POST", body: formData });
}
