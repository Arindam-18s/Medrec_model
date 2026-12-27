import os
import random
from collections import defaultdict

import psycopg
from dotenv import load_dotenv

load_dotenv()
random.seed(42)
N_ORDERS = int(os.environ.get("N_ORDERS", "8000"))

# Synthetic demo rules: which categories tend to be bought together.
# Replace with real order data once you have it.
AFFINITY = {
    "Medical & First Aid": ["Medical & First Aid", "Home & Hygiene", "Supplements"],
    "Medicines & Wellness": ["Medicines & Wellness", "Medical & First Aid", "Supplements"],
    "Supplements": ["Supplements", "Gym Equipment", "Activewear", "Medicines & Wellness"],
    "Skin Care": ["Skin Care", "Hair Care", "Shaving & Grooming"],
    "Hair Care": ["Hair Care", "Skin Care", "Shaving & Grooming"],
    "Shaving & Grooming": ["Shaving & Grooming", "Skin Care"],
    "Oral Care": ["Oral Care", "Skin Care", "Home & Hygiene"],
    "Home & Hygiene": ["Home & Hygiene", "Medical & First Aid", "Oral Care"],
    "Gym Equipment": ["Gym Equipment", "Activewear", "Supplements", "Bags & Accessories"],
    "Activewear": ["Activewear", "Gym Equipment", "Bags & Accessories"],
    "Bags & Accessories": ["Bags & Accessories", "Gym Equipment", "Activewear"],
    "Other": ["Other", "Home & Hygiene"],
}
SIZES = [2, 2, 3, 3, 4]
PARTNERS_PER_PRODUCT = 3
PARTNER_PROB = 0.75   # chance a basket item is a known partner of the anchor
ZIPF_S = 0.9          # popularity skew: higher means a few products dominate


def build_partners(products, by_cat):
    # Each product gets a fixed set of partners from its affinity categories.
    # Fixed partners make the same pairs repeat across orders, which is what
    # the co-purchase model needs to learn.
    partners = {}
    cat_of = dict(products)
    for pid, cat in products:
        pool = [
            x
            for c in AFFINITY.get(cat, [cat])
            for x in by_cat.get(c, [])
            if x != pid
        ]
        partners[pid] = random.sample(pool, min(PARTNERS_PER_PRODUCT, len(pool)))
    return partners, cat_of


def main():
    with psycopg.connect(os.environ["DATABASE_URL"], prepare_threshold=None) as conn:
        with conn.cursor() as cur:
            # Rx items never appear in synthetic baskets
            cur.execute("select id, category from products where rx_required = false and stock > 0")
            products = cur.fetchall()
            by_cat = defaultdict(list)
            for pid, cat in products:
                by_cat[cat].append(pid)

            partners, cat_of = build_partners(products, by_cat)

            # Zipf-like popularity: a shuffled ranking where the top products are
            # chosen as anchors far more often than the tail
            order = [pid for pid, _ in products]
            random.shuffle(order)
            weights = [1 / ((i + 1) ** ZIPF_S) for i in range(len(order))]

            baskets = []
            for _ in range(N_ORDERS):
                anchor = random.choices(order, weights)[0]
                basket = {anchor}
                size = random.choice(SIZES)
                tries = 0
                while len(basket) < size and tries < 25:
                    tries += 1
                    if partners[anchor] and random.random() < PARTNER_PROB:
                        basket.add(random.choice(partners[anchor]))
                    else:
                        cat = random.choice(AFFINITY.get(cat_of[anchor], [cat_of[anchor]]))
                        if by_cat.get(cat):
                            basket.add(random.choice(by_cat[cat]))
                baskets.append(basket)

            # Clear previous synthetic orders, then insert the new ones
            cur.execute(
                "delete from order_items where order_id in "
                "(select id from orders where user_id like %s)",
                ("synthetic-%",),
            )
            cur.execute("delete from orders where user_id like %s", ("synthetic-%",))
            cur.executemany(
                "insert into orders (user_id) values (%s)",
                [(f"synthetic-{i}",) for i in range(len(baskets))],
            )
            cur.execute("select id, user_id from orders where user_id like %s", ("synthetic-%",))
            order_id_by_user = {u: oid for oid, u in cur.fetchall()}

            rows = []
            for i, basket in enumerate(baskets):
                oid = order_id_by_user[f"synthetic-{i}"]
                for pid in basket:
                    rows.append((oid, pid, 1))
            cur.executemany(
                "insert into order_items (order_id, product_id, qty) values (%s, %s, %s)",
                rows,
            )
        conn.commit()
    print(f"inserted {len(baskets)} synthetic orders with {len(rows)} items")


if __name__ == "__main__":
    main()