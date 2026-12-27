import { supabase } from "../lib/supabase.js";
import { cors } from "../lib/http.js";
import { PUBLIC_COLS, publicProduct } from "../lib/product.js";

export default async function handler(req, res) {
  cors(res);
  const ids = String(req.query.ids || "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 20);
  const limit = Math.min(Number(req.query.limit) || 6, 20);

  if (!ids.length) return res.json({ items: [] });

  const { data, error } = await supabase
    .from("product_recs")
    .select(`product_id, rank, score, rec_product_id, product:products!rec_product_id(${PUBLIC_COLS})`)
    .in("product_id", ids)
    .order("rank")
    .limit(ids.length * 15);

  if (error) return res.status(500).json({ error: error.message });

  // Merge candidates from every cart item, summing scores
  const inCart = new Set(ids);
  const merged = new Map();
  for (const r of data || []) {
    const p = r.product;
    if (!p || inCart.has(r.rec_product_id) || p.stock <= 0 || p.rx_required) continue;
    const cur = merged.get(r.rec_product_id) || { product: p, score: 0, bestFrom: null, bestScore: -1 };
    cur.score += r.score;
    if (r.score > cur.bestScore) {
      cur.bestScore = r.score;
      cur.bestFrom = r.product_id;
    }
    merged.set(r.rec_product_id, cur);
  }

  const ranked = [...merged.values()].sort((a, b) => b.score - a.score).slice(0, limit);

  const { data: names } = await supabase.from("products").select("id,name").in("id", ids);
  const nameById = Object.fromEntries((names || []).map((n) => [n.id, n.name]));

  let items = ranked.map((x) => ({
    ...publicProduct(x.product),
    score: x.score,
    reason: `Often bought with ${nameById[x.bestFrom] || "items in your cart"}`,
  }));

  // Fallback when the model has no signal for these items
  if (!items.length) {
    const { data: pop } = await supabase
      .from("products")
      .select(PUBLIC_COLS)
      .gt("stock", 0)
      .eq("rx_required", false)
      .not("id", "in", `(${ids.join(",")})`)
      .order("rating_count", { ascending: false, nullsFirst: false })
      .limit(limit);
    items = (pop || []).map((p) => ({ ...publicProduct(p), score: 0, reason: "Popular right now" }));
  }

  res.setHeader("Cache-Control", "no-store");
  res.json({ items });
}