import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL;

export default function RecommendationRail({ productId, title = "Often bought together" }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/recs?product_id=${productId}&limit=6`)
      .then((r) => r.json())
      .then((d) => setItems(d.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [productId]);

  if (loading) return <p>Loading suggestions...</p>;
  if (!items.length) return null;

  return (
    <section style={{ marginTop: 24 }}>
      <h3>{title}</h3>
      <div style={{ display: "flex", gap: 16, overflowX: "auto" }}>
        {items.map((p) => (
          <div key={p.id} style={{ minWidth: 180, border: "1px solid #eee", borderRadius: 8, padding: 12 }}>
            <div style={{ fontWeight: 600 }}>{p.name}</div>
            <div style={{ color: "#666", fontSize: 13 }}>{p.category}</div>
            <div style={{ marginTop: 8 }}>₹{p.price.toFixed(2)}</div>
            <button style={{ marginTop: 8 }}>Add to cart</button>
          </div>
        ))}
      </div>
    </section>
  );
}