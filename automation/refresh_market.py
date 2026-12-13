
import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path

from app.scrapers.gmp import fetch_all_gmp
from app.company_identity import company_identity

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

FIELDS = {
    "value": "gmp_value",
    "pct": "gmp_pct",
    "range_low": "gmp_range_low",
    "range_high": "gmp_range_high",
    "rating_flames": "gmp_rating_flames",
    "as_of": "gmp_as_of",
    "subscription_overall": "sub_overall",
    "price": "price",
    "ipo_size": "ipo_size",
    "lot_size": "lot_size",
    "open_date": "open_date",
    "close_date": "close_date",
    "allotment_date": "allotment_date",
    "listing_date": "listing_date",
    "anchor": "anchor",
    "status": "status",
    "source": "gmp_source",
    "retrieved_at": "gmp_retrieved_at"
}

def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))

def valid(key, value):
    if value is None or value == "":
        return False

    if isinstance(value, float) and not math.isfinite(value):
        return False

    if key in ("price", "subscription_overall"):
        if not isinstance(value, (int, float)) or isinstance(value, bool):
            return False
        if key == "price":
            return value > 0
        return value >= 0

    return True


def synchronize(existing):
    dashboard = load("dashboard.json")
    manifest = load("manifest.json")

    lookup = {
        company_identity(row["company"]): row
        for row in existing
    }

    fields = set(FIELDS.values())
    dashboard_updated = 0
    company_updated = 0

    for row in dashboard["ipos"]:
        key = company_identity(row.get("company", ""))
        fresh = lookup.get(key)

        if fresh is None:
            continue

        for field in fields:
            if field in fresh:
                row[field] = fresh[field]

        dashboard_updated += 1

    for path in (DATA / "companies").glob("*-analysis.json"):
        row = json.loads(path.read_text(encoding="utf-8"))
        key = company_identity(row.get("company", ""))
        fresh = lookup.get(key)

        if fresh is None:
            continue

        for field in fields:
            if field in fresh:
                row[field] = fresh[field]

        json.dumps(row, allow_nan=False)
        company_updated += 1

    json.dumps(existing, allow_nan=False)
    json.dumps(dashboard, allow_nan=False)

    print("\n=== SYNCHRONIZATION TEST ===")
    print("Current IPO records:", len(existing))
    print("Dashboard records preserved:", len(dashboard["ipos"]))
    print("Dashboard matches:", dashboard_updated)
    print("Company analysis matches:", company_updated)
    print("API routes preserved:", len(manifest["endpoints"]))
    print("Filtered routes preserved:", len(manifest["filtered_endpoints"]))
    print("Historical files: UNCHANGED")

    if dashboard_updated < len(existing):
        raise RuntimeError("Incomplete dashboard matching")

    if company_updated != len(existing):
        raise RuntimeError("Incomplete company analysis matching")

    print("JSON synchronization: PASS")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    existing = load("ipos.json")
    print("Fetching market data...", flush=True)
    fresh = fetch_all_gmp()
    print("Market data received:", len(fresh), flush=True)

    if not isinstance(existing, list):
        raise RuntimeError("Unexpected existing IPO format")

    if not isinstance(fresh, list) or not fresh:
        raise RuntimeError("Market source unavailable")

    lookup = {}
    duplicates = set()

    for row in fresh:
        key = company_identity(str(row.get("matched_name", "")))
        if not key:
            continue
        if key in lookup:
            duplicates.add(key)
        lookup[key] = row

    for key in duplicates:
        lookup.pop(key, None)

    updated = 0
    unchanged = 0
    unmatched = 0

    for row in existing:
        key = company_identity(str(row.get("company", "")))
        source = lookup.get(key)

        if source is None:
            unmatched += 1
            continue

        changes = 0

        for src, dest in FIELDS.items():
            value = source.get(src)

            if valid(src, value) and row.get(dest) != value:
                row[dest] = value
                changes += 1

        if changes:
            updated += 1
            print("UPDATED:", row.get("company"), changes, "fields")
        else:
            unchanged += 1

    print("\n=== REFRESH SUMMARY ===")
    print("Existing IPOs:", len(existing))
    print("Fetched IPOs:", len(fresh))
    print("Updated:", updated)
    print("Unchanged:", unchanged)
    print("Unmatched:", unmatched)
    print("Ambiguous source identities:", len(duplicates))

    if updated + unchanged == 0:
        raise RuntimeError("No matching IPO records")

    synchronize(existing)

    if args.dry_run:
        print("Dry run: PASS")
        print("Files modified: NONE")
        return

    raise RuntimeError("Publishing disabled until integration validation")

if __name__ == "__main__":
    main()
