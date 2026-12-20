import { useEffect, useState } from "react";
import { getJson } from "./api";
import ProductPage from "./components/ProductPage";

export default function App() {
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(1);
  const [cart, setCart] = useState([]);

  useEffect(() => {
    getJson("/api/products?limit=500").then((d) => setProducts(d.items)).catch(() => {});
  }, []);

  function addToCart(product) {
    setCart((prev) => {
      const found = prev.find((i) => i.id === product.id);
      if (found) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  }

  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.qty * i.price, 0);

  return (
    <main style={{ maxWidth: 1000, margin: "32px auto", padding: "0 16px", fontFamily: "system-ui" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <select value={productId} onChange={(e) => setProductId(Number(e.target.value))} style={{ padding: 8, maxWidth: 420 }}>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <div>Cart: {count} items · ₹{total.toFixed(2)}</div>
      </header>

      <ProductPage key={productId} productId={productId} onAdd={addToCart} onOpen={setProductId} />
    </main>
  );
}