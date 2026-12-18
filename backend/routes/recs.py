from fastapi import APIRouter, Query
from db import get_conn

router = APIRouter()

@router.get("/recs")
def get_recs(product_id: int = Query(...), limit: int = Query(6, le=20)):
    sql = """
        select p.id, p.name, p.category, p.price, p.stock, r.score, r.source
        from product_recs r
        join products p on p.id = r.rec_product_id
        where r.product_id = %s
          and p.stock > 0
          and p.rx_required = false
        order by r.rank
        limit %s
    """
    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(sql, (product_id, limit))
        rows = cur.fetchall()

    if not rows:
        # fallback: category bestsellers (ordered by how often they were bought)
        fallback = """
            select p.id, p.name, p.category, p.price, p.stock, 0.0 as score, 'popular' as source
            from products p
            left join order_items oi on oi.product_id = p.id
            where p.stock > 0 and p.rx_required = false and p.id <> %s
            group by p.id
            order by count(oi.order_id) desc
            limit %s
        """
        with get_conn() as conn, conn.cursor() as cur:
            cur.execute(fallback, (product_id, limit))
            rows = cur.fetchall()

    return {"items": [
        {"id": r[0], "name": r[1], "category": r[2], "price": float(r[3]),
         "stock": r[4], "score": r[5], "source": r[6]}
        for r in rows
    ]}