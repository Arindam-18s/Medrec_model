import { supabase } from "../../lib/supabase.js";
import { cors } from "../../lib/http.js";
import { PUBLIC_COLS, publicProduct } from "../../lib/product.js";
import { generateDescription } from "../../lib/describe.js";

export default async function handler(req, res) {
  cors(res);
  const id = Number(req.query.id);

  const { data: p, error } = await supabase
    .from("products")
    .select(PUBLIC_COLS)
    .eq("id", id)
    .single();

  if (error || !p) return res.status(404).json({ error: "Product not found" });

  // Generate once for non-medical products that have no copy yet, then cache it
  if (!p.description && !p.rx_required) {
    try {
      const text = await generateDescription(p);
      if (text) {
        await supabase
          .from("products")
          .update({ description: text, description_status: "generated" })
          .eq("id", id);
        p.description = text;
      }
    } catch (e) {
      console.error("describe failed", id, e.message);
    }
  }

  res.json(publicProduct(p));
}