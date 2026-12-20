const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

const PROMPT = (p) => `Write a 2-sentence product description for an Indian online pharmacy and wellness store.
Product: ${p.name}
Category: ${p.category}
Plain English. Say what it is and its typical use. No dosage, no treatment or cure claims, no comparisons, no prices.
Return only the description text.`;

export async function generateDescription(product) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 200,
      messages: [{ role: "user", content: PROMPT(product) }],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data = await res.json();
  return data.content.map((b) => b.text || "").join("").trim();
}