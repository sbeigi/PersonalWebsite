import { setTimeout as delay } from "node:timers/promises";

export function isRateLimitedEditorialWrite(path, method = "GET") {
  const route = path.split("?")[0].replace(/^\/+|\/+$/g, "");
  const verb = method.toUpperCase();
  return (verb === "POST" && (route === "api/v1/content" || route === "api/v1/admin/media" ||
      /^api\/v1\/content\/[^/]+\/[^/]+\/revisions\/[^/]+\/restore$/.test(route) ||
      /^api\/v1\/admin\/taxonomy\/(categories|tags|series)$/.test(route))) ||
    ((verb === "PUT" || verb === "DELETE") && /^api\/v1\/admin\/taxonomy\/(categories|tags|series)\/[^/]+$/.test(route)) ||
    (verb === "PUT" && /^api\/v1\/content\/[^/]+\/(shared|[^/]+|[^/]+\/(article|structured))$/.test(route));
}

// Match the API's fixed write window for one exclusive disposable account.
// Measure permits from response completion so network time cannot put a
// subsequent request ahead of replenishment. Every attempt uses a slot.
export function editorialWritePacer({ now = () => performance.now(), wait = delay } = {}) {
  const completed = [];
  return async function paced(requests) {
    if (requests.length < 1 || requests.length > 8) throw new RangeError("Expected 1–8 editorial writes.");
    const excess = completed.length + requests.length - 8;
    if (excess > 0) {
      const remaining = completed[excess - 1] + 60_100 - now();
      if (remaining > 0) await wait(Math.ceil(remaining));
      completed.splice(0, excess);
    }
    return Promise.all(requests.map(async (request) => {
      try {
        return await request();
      } finally {
        completed.push(now());
      }
    }));
  };
}
