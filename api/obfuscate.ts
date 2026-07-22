import type { VercelRequest, VercelResponse } from "@vercel/node";
import { applyCors } from "../lib/cors.js";
import { runObfuscate } from "../lib/pipeline.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  try {
    const { code, options } = (req.body ?? {}) as { code?: unknown; options?: unknown };

    if (typeof code !== "string" || code.length === 0) {
      res.status(400).json({ error: "Invalid 'code' parameter" });
      return;
    }

    if (code.length > 500_000) {
      res.status(413).json({ error: "Input too large. Max 500,000 characters." });
      return;
    }

    const opts = (options && typeof options === "object" ? options : {}) as Record<string, unknown>;

    console.log(`[API] /api/obfuscate - VM: ${opts.vmType ?? "none"}, length: ${code.length}`);

    const result = runObfuscate(code, opts as any);
    res.status(200).json(result);
  } catch (err: any) {
    console.error("[API-ERROR] /api/obfuscate failed:", err);
    if (err?.message === "Lexer error") {
      res.status(400).json({ error: "Lexer error", details: err.details });
      return;
    }
    res.status(500).json({ error: `Server error: ${err?.message ?? "unknown error"}` });
  }
}
