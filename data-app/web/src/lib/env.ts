declare global {
  interface Window {
    __DATA_APP_CONFIG__?: { apiUrl?: string };
  }
}

const injected = window.__DATA_APP_CONFIG__?.apiUrl?.trim() ?? "";
export const env = Object.freeze({
  apiUrl: injected.startsWith("__") ? "" : injected.replace(/\/$/, ""),
});
