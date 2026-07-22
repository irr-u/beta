import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors } from "../lib/cors.js";
import { validate } from "../compiler/LuauCompiler.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  try {
    const { code } = (req.body ?? {}) as { code?: unknown };

    if (typeof code !== "string" || code.length === 0) {
      res.status(400).json({ error: "Invalid 'code' parameter" });
      return;
    }

    if (code.length > 500_000) {
      res.status(413).json({ error: "Input too large. Max 500,000 characters." });
      return;
    }

    console.log(`[API] /api/validate - Code length: ${code.length} characters`);
    const result = validate(code);
    res.status(200).json(result);
  } catch (err: any) {
    console.error("[API-ERROR] /api/validate failed:", err);
    res.status(500).json({ error: `Server error: ${err?.message ?? "unknown error"}` });
  }
}
