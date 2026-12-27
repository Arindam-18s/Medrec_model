import { supabase } from "../../lib/supabase.js";
import { cors } from "../../lib/http.js";
import { PUBLIC_COLS, publicProduct } from "../../lib/product.js";

export default async function handler(req, res) {
  cors(res);
  const id = Number(req.query.id);

  const { data: p, error } = await supabase
    .from("products")
    .select(PUBLIC_COLS)
    .eq("id", id)
    .single();

  if (error || !p) return res.status(404).json({ error: "Product not found" });
  res.json(publicProduct(p));
}