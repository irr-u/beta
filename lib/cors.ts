import type { VercelRequest, VercelResponse } from "@vercel/node";

/**
 * Applies permissive CORS headers so this API can be called from any
 * frontend (browser apps, Roblox plugin tooling, etc).
 * Returns true if the request was an OPTIONS preflight and has already
 * been responded to (caller should return immediately in that case).
 */
export function applyCors(req: VercelRequest, res: VercelResponse): boolean {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}
