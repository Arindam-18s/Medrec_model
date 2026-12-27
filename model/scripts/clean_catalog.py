import glob
import os
import re

import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
RAW_DIR = os.path.join(HERE, "..", "data", "raw")
OUT = os.path.join(HERE, "..", "data", "catalog.csv")

# Drug-like names are flagged and kept out of automated recommendations.
RX = r"(?i)\b(?:tablets?|capsules?|injection|syrup|suspension|\d+\s?mg)\b"

HEALTH_RULES = [
    ("Medical & First Aid", r"thermometer|oximeter|bandage|sanitizer|antiseptic|dettol|glucometer|bp monitor|plaster|first aid|mask"),
    ("Medicines & Wellness", r"tablet|capsule|syrup|ointment|balm|vapor|vaporub|pain|cough|cold|himalaya"),
    ("Skin Care", r"face wash|cleanser|moisturi|serum|sunscreen|lotion|scrub|toner|skin|cream"),
    ("Hair Care", r"hair|shampoo|conditioner|scalp"),
    ("Oral Care", r"toothpaste|toothbrush|mouthwash|tooth"),
    ("Shaving & Grooming", r"razor|shav|trimmer|hair removal"),
    ("Supplements", r"protein|whey|creatine|vitamin|supplement|omega|collagen"),
    ("Home & Hygiene", r"clean|detergent|insect|mosquito|tissue|wipe|soap|dish|descal"),
    ("Baby Care", r"diaper|mamypoko|pampers|baby|wipes for baby"),
]
FITNESS_RULES = [
    ("Gym Equipment", r"dumbbell|barbell|kettlebell|resistance|band|bench|skipping|rope|gym set|treadmill|weight"),
    ("Activewear", r"t-?shirt|track|pant|jogger|shorts|bra\b|legging|tank|jersey|shirt"),
    ("Bags & Accessories", r"bag|backpack|bottle|belt|glove|strap|wrist"),
    ("Supplements", r"protein|whey|creatine|vitamin|supplement|omega"),
]


def classify(name, main_category):
    rules = FITNESS_RULES if "fitness" in str(main_category).lower() else HEALTH_RULES
    n = name.lower()
    for cat, pattern in rules:
        if re.search(pattern, n):
            return cat
    return "Other"


def to_num(value):
    if pd.isna(value):
        return None
    cleaned = re.sub(r"[^\d.]", "", str(value))
    return float(cleaned) if cleaned and cleaned != "." else None


def load_raw():
    paths = sorted(glob.glob(os.path.join(RAW_DIR, "*.csv")))
    if not paths:
        raise SystemExit(f"No CSV files found in {os.path.normpath(RAW_DIR)}")
    frames = []
    for p in paths:
        print(f"reading {os.path.basename(p)}")
        frames.append(pd.read_csv(p))
    return pd.concat(frames, ignore_index=True)


def main():
    df = load_raw()
    print(f"raw rows: {len(df)}")

    df = df.copy()
    df["name"] = df["name"].astype(str).str.strip()
    df["price"] = df["discount_price"].map(to_num).fillna(df["actual_price"].map(to_num))
    df["mrp"] = df["actual_price"].map(to_num)
    df["rating"] = df["ratings"].map(to_num)
    df["rating_count"] = df["no_of_ratings"].map(to_num)
    df["name_needs_rewrite"] = df["name"].str.endswith("...")
    df["rx_required"] = df["name"].str.contains(RX, regex=True)
    df["category"] = [classify(n, m) for n, m in zip(df["name"], df["main_category"])]
    df["source_link"] = df["link"].astype(str).str.split("?").str[0]
    df["image_url"] = df["image"]
    df["stock"] = 50  # demo value, the source has no stock data
    df["description"] = ""

    df = df.dropna(subset=["price"])
    df = df[df["name"].str.len() >= 5].copy()
    df["key"] = df["name"].str.lower().str.replace(r"\s+", " ", regex=True)
    df = df.drop_duplicates("key")

    cols = [
        "name", "category", "sub_category", "price", "mrp", "stock", "rx_required",
        "description", "image_url", "source_link", "rating", "rating_count", "name_needs_rewrite",
    ]
    df[cols].to_csv(OUT, index=False)

    print(f"wrote {len(df)} products to {os.path.normpath(OUT)}")
    print(df["category"].value_counts().to_string())
    print(f"rx flagged: {int(df['rx_required'].sum())}")
    print(f"names needing rewrite: {int(df['name_needs_rewrite'].sum())}")


if __name__ == "__main__":
    main()