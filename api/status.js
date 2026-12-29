export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const checks = {
    geminiApiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
    twelveDataApiKeyConfigured: Boolean(process.env.TWELVE_DATA_API_KEY),
    geminiModelConfigured: Boolean(process.env.GEMINI_MODEL),
    vercelEnvironment: process.env.VERCEL_ENV || "unknown"
  };
  return res.status(200).json({
    app: "RAMAN",
    status: "ok",
    checkedAt: new Date().toISOString(),
    checks,
    note: "Configuration presence only; secret values are never exposed and upstream availability is not guaranteed."
  });
}
