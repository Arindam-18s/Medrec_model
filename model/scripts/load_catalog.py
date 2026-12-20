import csv
import os
import psycopg
from dotenv import load_dotenv

load_dotenv()
CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "catalog.csv")

SQL = """
insert into products
  (name, category, sub_category, price, mrp, stock, rx_required, description,
   image_url, source_link, rating, rating_count, name_needs_rewrite)
values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
on conflict (name) do update set
  category = excluded.category,
  sub_category = excluded.sub_category,
  price = excluded.price,
  mrp = excluded.mrp,
  stock = excluded.stock,
  rx_required = excluded.rx_required,
  image_url = excluded.image_url,
  source_link = excluded.source_link,
  rating = excluded.rating,
  rating_count = excluded.rating_count,
  name_needs_rewrite = excluded.name_needs_rewrite,
  description = coalesce(nullif(products.description, ''), excluded.description)
"""

def num(v):
    return float(v) if v not in ("", None) else None

def main():
    rows = []
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            rows.append((
                r["name"], r["category"], r["sub_category"], float(r["price"]),
                num(r["mrp"]), int(r["stock"]), r["rx_required"].lower() == "true",
                r["description"] or None, r["image_url"], r["source_link"],
                num(r["rating"]), int(float(r["rating_count"])) if r["rating_count"] else None,
                r["name_needs_rewrite"].lower() == "true",
            ))

    with psycopg.connect(os.environ["DATABASE_URL"], prepare_threshold=None) as conn:
        with conn.cursor() as cur:
            cur.executemany(SQL, rows)
        conn.commit()
    print(f"upserted {len(rows)} products")

if __name__ == "__main__":
    main()