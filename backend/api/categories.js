import { supabase } from "../lib/supabase.js";
import { cors } from "../lib/http.js";

export default async function handler(req, res) {
  cors(res);
  const { data, error } = await supabase.from("products").select("category").gt("stock", 0);
  if (error) return res.status(500).json({ error: error.message });

  const counts = {};
  for (const r of data) counts[r.category] = (counts[r.category] || 0) + 1;

  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  res.json({
    items: Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count })),
  });
}