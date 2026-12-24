export const demo = new URLSearchParams(location.search).has("demo");
export const login = "http://localhost:8084/oauth2/authorization/login";
export function token() {
  return decodeURIComponent(
    document.cookie
      .split("; ")
      .find((x) => x.startsWith("XSRF-TOKEN="))
      ?.slice(11) || "",
  );
}
export async function request(path, method = "GET", body) {
  const headers = { Accept: "application/json" };
  if (method !== "GET") headers["X-XSRF-TOKEN"] = token();
  if (body) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch("/api/" + path, {
      method,
      headers,
      body: JSON.stringify(body),
      redirect: "manual",
      signal: AbortSignal.timeout(90000),
    });
  } catch {
    throw Error("Could not connect to the server. Please try again.");
  }
  const status = response.status;
  if (status === 204) return;
  if (
    !status ||
    status === 401 ||
    status === 302 ||
    response.headers.get("content-type")?.includes("text/html")
  )
    throw Error("Sign in to Trainwise and reconnect.");
  if (!response.ok)
    throw Error(
      {
        400: "Check your entries and try again.",
        403: "Access denied or session expired. Please sign in again.",
        404: "We couldn’t find this item. Refresh the page.",
        409:
          method === "POST" && path.endsWith("/exercises")
            ? "This exercise is already in your workout."
            : "The data has changed. Refresh the page.",
      }[status] || "Server error (" + status + ").",
    );
  return response.json();
}

const plans = "training-plans";
export const workouts = (id) => plans + "/" + id + "/workouts";
export const entries = (p, w) => workouts(p) + "/" + w + "/exercises";
export const api = demo
  ? async (...args) => (await import("./demo")).simulate(...args)
  : request;
