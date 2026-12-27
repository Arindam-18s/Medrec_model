import { useEffect, useMemo, useState } from "react";
import { getJson } from "./api";
import ProductGrid from "./components/ProductGrid";
import Cart from "./components/Cart";
import RecommendationRail from "./components/RecommendationRail";

const PAGE = 48;
const CART_KEY = "medirec-cart";

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
  const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    getJson("/api/categories").then((d) => setCategories(d.items)).catch(() => {});
  }, []);

  // Reload from the first page when search or category changes (debounced)
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      setLoading(true);
      const qs = new URLSearchParams({ limit: PAGE, offset: 0 });
      if (q) qs.set("q", q);
      if (category) qs.set("category", category);
      getJson(`/api/products?${qs}`)
        .then((d) => {
          if (cancelled) return;
          setProducts(d.items);
          setOffset(d.items.length);
          setHasMore(d.items.length === PAGE);
          setError(null);
        })
        .catch((e) => !cancelled && (setProducts([]), setError(e.message)))
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, category]);

  function loadMore() {
    const qs = new URLSearchParams({ limit: PAGE, offset });
    if (q) qs.set("q", q);
    if (category) qs.set("category", category);
    setLoading(true);
    getJson(`/api/products?${qs}`)
      .then((d) => {
        setProducts((prev) => [...prev, ...d.items]);
        setOffset((o) => o + d.items.length);
        setHasMore(d.items.length === PAGE);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  function addToCart(p) {
    if (p.rx_required) return;
    setCart((prev) => {
      const found = prev.find((i) => i.id === p.id);
      if (found) return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: p.id, name: p.name, price: p.price, image_url: p.image_url, qty: 1 }];
    });
    setCartOpen(true);
  }

  const count = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.qty * i.price, 0);
  const cartIds = useMemo(
    () => cart.map((i) => i.id).sort((a, b) => a - b).join(","),
    [cart]
  );

  return (
    <div style={{ fontFamily: "system-ui", maxWidth: 1200, margin: "0 auto", padding: 16 }}>
      <header
        style={{
          display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap",
          position: "sticky", top: 0, background: "#fff", padding: "8px 0", zIndex: 2,
        }}
      >
        <strong style={{ fontSize: 20 }}>MediRec</strong>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search medicines, devices, skin care..."
          style={{ flex: 1, minWidth: 220, padding: 8 }}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ padding: 8 }}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.name} value={c.name}>{c.name} ({c.count})</option>
          ))}
        </select>
        <button onClick={() => setCartOpen((v) => !v)} style={{ padding: "8px 12px" }}>
          Cart ({count}) · ₹{total.toFixed(2)}
        </button>
      </header>

      <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
        <main style={{ flex: 1, minWidth: 0 }}>
          {error && <p style={{ color: "crimson" }}>Could not load products: {error}</p>}
          <ProductGrid products={products} onAdd={addToCart} />
          {loading && <p>Loading...</p>}
          {!loading && hasMore && products.length > 0 && (
            <button onClick={loadMore} style={{ marginTop: 16, padding: 10 }}>Load more</button>
          )}
          {!loading && products.length === 0 && <p>No products match.</p>}
        </main>

        {cartOpen && (
          <aside
            style={{
              width: 340,
              border: "1px solid #e4e7eb",
              borderRadius: 8,
              padding: 12,
              position: "sticky",
              top: 70,
              background: "#fff",
            }}
          >
            <Cart cart={cart} setCart={setCart} />
            <RecommendationRail cartIds={cartIds} onAdd={addToCart} />
          </aside>
        )}
      </div>
    </div>
  );
}