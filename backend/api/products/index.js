import { supabase } from "../../lib/supabase.js";
import { cors } from "../../lib/http.js";
import { PUBLIC_COLS, publicProduct } from "../../lib/product.js";

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();

  const q = String(req.query.q || "").trim().replace(/[%,()]/g, "");
  const category = String(req.query.category || "").trim();
  const limit = Math.min(Number(req.query.limit) || 48, 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  let query = supabase
    .from("products")
    .select(PUBLIC_COLS)
    .gt("stock", 0)
    .order("rating_count", { ascending: false, nullsFirst: false })
    .order("id")
    .range(offset, offset + limit - 1);

  if (q) query = query.ilike("name", `%${q}%`);
  if (category) query = query.eq("category", category);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  res.json({ items: data.map(publicProduct), offset, limit });
}