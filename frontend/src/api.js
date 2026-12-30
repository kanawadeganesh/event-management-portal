import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
  headers: { "X-CSRF-Protection": "1" },
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config.url.includes("/auth/login")
    )
      window.dispatchEvent(
        new CustomEvent("auth:expired", { detail: error.response.data }),
      );
    return Promise.reject(error);
  },
);
export const errorMessage = (error) =>
  error.response?.data?.errors
    ?.map((e) => `${e.field}: ${e.message}`)
    .join(" · ") ||
  error.response?.data?.message ||
  "Could not reach the server. Please try again.";
const detectedZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
export const browserTimezone =
  detectedZone === "Asia/Calcutta" ? "Asia/Kolkata" : detectedZone;
export const timezones = [
  ...new Set([
    browserTimezone,
    "UTC",
    "Asia/Kolkata",
    ...(Intl.supportedValuesOf?.("timeZone") || []).filter(
      (zone) => zone !== "Asia/Calcutta",
    ),
  ]),
];
export function mediaUrl(url) {
  return `${api.defaults.baseURL.replace(/\/api\/v1\/?$/, "")}${url}`;
}
