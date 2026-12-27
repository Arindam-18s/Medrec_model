export default function Cart({ cart, setCart }) {
  const total = cart.reduce((s, i) => s + i.qty * i.price, 0);

  function change(id, delta) {
    setCart((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  }

  if (!cart.length) return <p>Your cart is empty.</p>;

  return (
    <div>
      <h3 style={{ marginTop: 0 }}>Your cart</h3>
      {cart.map((i) => (
        <div key={i.id} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <img
            src={i.image_url}
            alt=""
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
            style={{ width: 40, height: 40, objectFit: "contain" }}
          />
          <div style={{ flex: 1, fontSize: 13 }}>
            {i.name}
            <div style={{ color: "#888" }}>₹{i.price.toFixed(2)}</div>
          </div>
          <button onClick={() => change(i.id, -1)}>−</button>
          <span>{i.qty}</span>
          <button onClick={() => change(i.id, 1)}>+</button>
        </div>
      ))}
      <p><strong>Total: ₹{total.toFixed(2)}</strong></p>
      <button disabled style={{ width: "100%", padding: 10 }}>Checkout (coming next)</button>
    </div>
  );
}