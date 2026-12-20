import json
import os
import re
import sys
import time

import psycopg
from dotenv import load_dotenv
from openai import OpenAI, RateLimitError

load_dotenv()

MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")
BATCH = int(os.environ.get("BATCH_SIZE", "25"))
# Pause between requests so we stay under the free tier's per-minute token limit
PAUSE = float(os.environ.get("PAUSE_SECONDS", "40"))
MEDICAL = {"Medical & First Aid", "Medicines & Wellness", "Supplements"}

client = OpenAI(
    base_url="https://api.groq.com/openai/v1",
    api_key=os.environ["GROQ_API_KEY"],
)

SYSTEM = """You write product copy for an Indian online pharmacy and wellness store.
Input is a JSON array of products. Return a JSON object with one key "items",
whose value is an array with one object per product, each having:
- id: the same id as the input
- description: 2 short plain-English sentences on what the product is and its typical use.
  No dosage, no treatment or cure claims, no comparisons with other brands, no prices.
- clean_name: if needs_rewrite is true, a clean product name under 80 characters that keeps
  the brand and key specs. Otherwise null.
If you are unsure what the product is, set description to "Product details to be confirmed."
Output only the JSON object."""

FETCH = """
select id, name, category, rx_required, name_needs_rewrite
from products
where description_status = 'missing'
order by id
limit %s
"""


class DailyQuotaExhausted(Exception):
    pass


def parse_items(text):
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip())
    data = json.loads(text)
    items = data["items"] if isinstance(data, dict) else data
    return {int(i["id"]): i for i in items}


def ask_groq(payload):
    """Returns a dict of results, or None if the batch failed for a non-quota reason."""
    for attempt in range(1, 4):
        try:
            resp = client.chat.completions.create(
                model=MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM},
                    {"role": "user", "content": json.dumps(payload)},
                ],
                response_format={"type": "json_object"},
                reasoning_effort="low",
                temperature=0.3,
                max_completion_tokens=4000,
            )
            return parse_items(resp.choices[0].message.content)
        except RateLimitError as e:
            msg = str(e)
            if "per day" in msg or "(RPD)" in msg:
                raise DailyQuotaExhausted(msg)
            print("  per-minute limit hit, waiting 65 seconds")
            time.sleep(65)
        except Exception as e:
            print(f"  attempt {attempt} failed: {e}")
            time.sleep(5 * attempt)
    return None


def save_results(conn, rows, results):
    with conn.cursor() as cur:
        for pid, _name, category, rx, _ in rows:
            item = results.get(pid)
            if not item or not item.get("description"):
                cur.execute(
                    "update products set description_status = 'error' where id = %s",
                    (pid,),
                )
                continue
            status = "needs_review" if (rx or category in MEDICAL) else "generated"
            cur.execute(
                """update products
                   set description = %s,
                       description_status = %s,
                       name = coalesce(%s, name),
                       name_needs_rewrite = false
                   where id = %s""",
                (item["description"], status, item.get("clean_name"), pid),
            )
    conn.commit()


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else None
    done = 0
    try:
        with psycopg.connect(os.environ["DATABASE_URL"], prepare_threshold=None) as conn:
            while limit is None or done < limit:
                with conn.cursor() as cur:
                    cur.execute(FETCH, (BATCH,))
                    rows = cur.fetchall()
                if not rows:
                    print("every product has copy now")
                    break

                payload = [
                    {"id": r[0], "name": r[1], "category": r[2], "needs_rewrite": r[4]}
                    for r in rows
                ]
                results = ask_groq(payload)
                if results is None:
                    # Non-quota failure: mark only this batch so the loop keeps moving.
                    # Reset with the SQL in the README if you want to retry them.
                    print("batch failed, marking it as error and continuing")
                    results = {}

                save_results(conn, rows, results)
                done += len(rows)
                print(f"processed {done} products this run")
                time.sleep(PAUSE)

    except DailyQuotaExhausted:
        print()
        print("Groq's daily limit for this model is used up.")
        print("Progress is saved. Run this script again after the daily reset.")


if __name__ == "__main__":
    main()