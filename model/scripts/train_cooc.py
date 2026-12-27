import os
from collections import defaultdict

import psycopg
from dotenv import load_dotenv

load_dotenv()
TOP_K = 10
MIN_PAIR = 3   # ignore pairs bought together fewer than this many times

PAIR_SQL = """
    select a.product_id, b.product_id, count(*) as n
    from order_items a
    join order_items b
      on a.order_id = b.order_id and a.product_id < b.product_id
    group by 1, 2
    having count(*) >= %s
"""


def main():
    with psycopg.connect(os.environ["DATABASE_URL"], prepare_threshold=None) as conn:
        with conn.cursor() as cur:
            cur.execute("select count(*) from orders")
            n_orders = cur.fetchone()[0]

            cur.execute("select product_id, count(distinct order_id) from order_items group by 1")
            item_count = dict(cur.fetchall())

            cur.execute(PAIR_SQL, (MIN_PAIR,))
            pairs = cur.fetchall()

            # Lift: how much more often a and b appear together than chance.
            # Lift corrects for popularity, so bestsellers don't dominate every rail.
            neighbors = defaultdict(list)
            for a, b, n in pairs:
                lift = (n * n_orders) / (item_count[a] * item_count[b])
                neighbors[a].append((b, lift, n))
                neighbors[b].append((a, lift, n))

            cur.execute("delete from product_recs")
            rows = []
            for pid, cands in neighbors.items():
                cands.sort(key=lambda x: (x[1], x[2]), reverse=True)
                for rank, (rec, lift, _n) in enumerate(cands[:TOP_K], start=1):
                    rows.append((pid, rec, round(lift, 4), "cooc_lift", rank))

            cur.executemany(
                "insert into product_recs (product_id, rec_product_id, score, source, rank) "
                "values (%s, %s, %s, %s, %s)",
                rows,
            )
        conn.commit()
    print(f"wrote {len(rows)} recommendation rows for {len(neighbors)} products")


if __name__ == "__main__":
    main()