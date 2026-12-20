import { useEffect, useState } from "react";
import { getJson } from "../api";

export default function RecommendationRail({ productId, onAdd, onOpen, title = "Often bought together" }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getJson(`/api/recs?product_id=${productId}&limit=6`)
      .then((d) => !cancelled && setItems(d.items))
      .catch(() => !cancelled && setItems([]))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [productId]);

  if (loading) return <p>Loading suggestions...</p>;
  if (!items.length) return null;

  return (
    <section style={{ marginTop: 32 }}>
      <h3>{title}</h3>
      <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 8 }}>
        {items.map((p) => (
          <div key={p.id} style={{ minWidth: 200, border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <img
              src={p.image_url}
              alt={p.name}
              onError={(e) => (e.currentTarget.style.display = "none")}
              style={{ width: "100%", height: 120, objectFit: "contain" }}
            />
            <button
              onClick={() => onOpen(p.id)}
              style={{ background: "none", border: "none", padding: 0, fontWeight: 600, cursor: "pointer", textAlign: "left" }}
            >
              {p.name}
            </button>
            <div style={{ color: "#888", fontSize: 13 }}>{p.category}</div>
            <div style={{ marginTop: 8 }}>₹{p.price.toFixed(2)}</div>
            <button style={{ marginTop: 8 }} onClick={() => onAdd(p)}>Add to cart</button>
          </div>
        ))}
      </div>
    </section>
  );
}