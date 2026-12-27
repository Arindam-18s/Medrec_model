export default function ProductGrid({ products, onAdd }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
      {products.map((p) => (
        <ProductCard key={p.id} p={p} onAdd={onAdd} />
      ))}
    </div>
  );
}

function ProductCard({ p, onAdd }) {
  return (
    <div style={{
                  border: "1px solid #e4e7eb",
                  borderRadius: 10,
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  background: "#cfcdcd",
                }}>
    <img
        src={p.image_url}
        alt={p.name}
        loading="lazy"
        onError={(e) => (e.currentTarget.style.visibility = "hidden")}
        style={{ width: "100%", height: 160, objectFit: "contain" }}
      />
      <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.3 }}>{p.name}</div>
      <div style={{ color: "#9e0404", fontSize: 12 }}>
        {p.category}
        {p.rx_required ? " · Prescription required" : ""}
      </div>
      <div style={{ fontSize: 13, color: "#4b5563", flex: 1 }}>
        {p.description || (p.rx_required ? "" : "Description coming soon.")}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>₹{p.price.toFixed(2)}</strong>
        <button disabled={p.rx_required} onClick={() => onAdd(p)}>
          {p.rx_required ? "Rx only" : "Add"}
        </button>
      </div>
    </div>
  );
}