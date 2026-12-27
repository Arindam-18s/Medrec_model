import { supabase } from "../lib/supabase.js";
import { cors } from "../lib/http.js";

export default async function handler(req, res) {
  cors(res);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const url = process.env.SUPABASE_URL || "";

  const { count: total, error } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true });

  res.json({
    supabaseHost: url ? new URL(url).host : "MISSING",
    keyIsSecret: key.startsWith("sb_secret_") || key.includes('"role":"service_role"'),
    keyIsPublishable: key.startsWith("sb_publishable_"),
    totalProducts: total,
    error: error?.message || null,
  });
}