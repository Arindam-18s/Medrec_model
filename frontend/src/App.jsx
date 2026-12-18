import RecommendationRail from "./components/RecommendationRail";

export default function App() {
  return (
    <main style={{ maxWidth: 960, margin: "40px auto", fontFamily: "system-ui" }}>
      <h1>Digital Thermometer</h1>
      <p>Price: ₹299.00</p>
      <RecommendationRail productId={1} />
    </main>
  );
}