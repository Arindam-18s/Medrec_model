import os
import psycopg
from dotenv import load_dotenv

load_dotenv()
TOP_K = 10

# count how often product pairs appear in the same order, then keep the top K per product
PAIRS_SQL = """
    select a.product_id, b.product_id, count(*) as n
    from order_items a
    join order_items b
      on a.order_id = b.order_id and a.product_id <> b.product_id
    group by a.product_id, b.product_id
"""

def main():
    with psycopg.connect(os.environ["DATABASE_URL"], autocommit=False) as conn:
        with conn.cursor() as cur:
            cur.execute(PAIRS_SQL)
            pairs = cur.fetchall()

            by_product = {}
            for p, q, n in pairs:
                by_product.setdefault(p, []).append((q, n))

            cur.execute("delete from product_recs")
            rows = []
            for p, cands in by_product.items():
                cands.sort(key=lambda x: x[1], reverse=True)
                total = sum(n for _, n in cands) or 1
                for rank, (q, n) in enumerate(cands[:TOP_K], start=1):
                    rows.append((p, q, n / total, "cooc", rank))

            cur.executemany(
                "insert into product_recs (product_id, rec_product_id, score, source, rank) "
                "values (%s, %s, %s, %s, %s)",
                rows,
            )
        conn.commit()
    print(f"wrote {len(rows)} recommendation rows for {len(by_product)} products")

if __name__ == "__main__":
    main()