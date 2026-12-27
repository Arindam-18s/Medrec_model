import { useEffect, useState } from "react";
import { getJson } from "../api";

export default function RecommendationRail({ cartIds, onAdd }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!cartIds) {
      setItems([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getJson(`/api/cart-recs?ids=${cartIds}&limit=6`)
      .then((d) => !cancelled && setItems(d.items))
      .catch(() => !cancelled && setItems([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [cartIds]);

  if (!cartIds) return null;

  return (
    <section style={{ marginTop: 16, borderTop: "1px solid #eee", paddingTop: 12 }}>
      <h4 style={{ margin: "0 0 8px" }}>Frequently bought with your cart</h4>
      {loading && <p style={{ fontSize: 13 }}>Finding picks...</p>}
      {!loading &&
        items.map((p) => (
          <div key={p.id} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
            <img
              src={p.image_url}
              alt=""
              onError={(e) => (e.currentTarget.style.visibility = "hidden")}
              style={{ width: 44, height: 44, objectFit: "contain" }}
            />
            <div style={{ flex: 1, fontSize: 13 }}>
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div style={{ color: "#888", fontSize: 12 }}>{p.reason}</div>
              <div>₹{p.price.toFixed(2)}</div>
            </div>
            <button disabled={p.rx_required} onClick={() => onAdd(p)}>Add</button>
          </div>
        ))}
    </section>
  );
}