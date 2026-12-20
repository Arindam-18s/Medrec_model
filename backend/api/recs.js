import { supabase } from "../lib/supabase.js";
import { cors } from "../lib/http.js";
import { PUBLIC_COLS, publicProduct } from "../lib/product.js";

export default async function handler(req, res) {
  cors(res);
  const productId = Number(req.query.product_id);
  const limit = Math.min(Number(req.query.limit || 6), 20);

  const { data, error } = await supabase
    .from("product_recs")
    .select(`rank, score, source, product:products!rec_product_id(${PUBLIC_COLS})`)
    .eq("product_id", productId)
    .order("rank")
    .limit(limit * 3);

  if (error) return res.status(500).json({ error: error.message });

  let items = (data || [])
    .filter((r) => r.product && r.product.stock > 0 && !r.product.rx_required)
    .slice(0, limit)
    .map((r) => ({ ...publicProduct(r.product), score: r.score, source: r.source }));

  // No co-purchase data: fall back to the most-reviewed in-stock products
  if (!items.length) {
    const { data: pop } = await supabase
      .from("products")
      .select(PUBLIC_COLS)
      .gt("stock", 0)
      .eq("rx_required", false)
      .neq("id", productId)
      .order("rating_count", { ascending: false, nullsFirst: false })
      .limit(limit);
    items = (pop || []).map((p) => ({ ...publicProduct(p), score: 0, source: "popular" }));
  }

  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
  res.json({ items });
}