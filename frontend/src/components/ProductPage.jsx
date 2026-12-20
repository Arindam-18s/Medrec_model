import { useEffect, useState } from "react";
import { getJson } from "../api";
import RecommendationRail from "./RecommendationRail";

export default function ProductPage({ productId, onAdd, onOpen }) {
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    getJson(`/api/products/${productId}`)
      .then((p) => !cancelled && setProduct(p))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [productId]);

  if (error) return <p>Could not load product ({error}).</p>;
  if (!product) return <p>Loading product...</p>;

  return (
    <div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <img
          src={product.image_url}
          alt={product.name}
          onError={(e) => (e.currentTarget.style.display = "none")}
          style={{ width: 260, height: 260, objectFit: "contain", border: "1px solid #eee", borderRadius: 8 }}
        />
        <div style={{ flex: 1, minWidth: 260 }}>
          <h1 style={{ marginTop: 0 }}>{product.name}</h1>
          <p style={{ color: "#888" }}>{product.category}</p>
          <p>{product.description}</p>
          <p style={{ fontSize: 22 }}>₹{product.price.toFixed(2)}</p>
          <p style={{ color: product.stock > 0 ? "green" : "crimson" }}>
            {product.stock > 0 ? "In stock" : "Out of stock"}
          </p>
          <button disabled={product.stock <= 0} onClick={() => onAdd(product)}>
            Add to cart
          </button>
        </div>
      </div>

      <RecommendationRail productId={product.id} onAdd={onAdd} onOpen={onOpen} />
    </div>
  );
}