const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parseOrigins(configured) {
  return String(configured || "http://localhost:5173")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      try {
        return [new URL(entry).origin];
      } catch {
        return [];
      }
    });
}

/**
 * Checks whether an HTTP or WebSocket Origin header is allowed to access the backend.
 * In non-production environments, any local loopback port is permitted alongside FRONTEND_URL
 * so Vite port fallbacks (e.g. 5173 -> 5174) remain functional.
 */
export function isAllowedFrontendOrigin(origin) {
  if (!origin) return false;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  const allowed = parseOrigins(process.env.FRONTEND_URL);
  if (allowed.includes(parsed.origin)) return true;

  return (
    process.env.NODE_ENV !== "production" &&
    (parsed.protocol === "http:" || parsed.protocol === "https:") &&
    LOCAL_DEV_HOSTS.has(parsed.hostname)
  );
}
