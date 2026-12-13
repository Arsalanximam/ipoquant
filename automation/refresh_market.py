
import argparse
import json
import math
from datetime import datetime, timezone
from pathlib import Path

from app.scrapers.gmp import fetch_all_gmp
from app.company_identity import company_identity


from app.market_calculations import (
    estimated_listing_price,
    estimated_listing_premium,
    lot_investment,
    is_closing_soon
)

ROOT = Path(__file__).resolve().parent.parent
import os

DATA = Path(
    os.environ.get(
        "IPOQUANT_DATA_DIR",
        str(ROOT / "data")
    )
).resolve()

if not (DATA / "manifest.json").is_file():
    raise RuntimeError("Market state manifest missing")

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

    numeric = {
        "price", "value", "pct",
        "range_low", "range_high",
        "rating_flames", "subscription_overall"
    }

    if key in numeric:
        if isinstance(value, bool):
            return False

        if not isinstance(value, (int, float)):
            return False

        if not math.isfinite(value):
            return False

        if key == "price":
            return value > 0

        if key in ("subscription_overall", "rating_flames"):
            return value >= 0

    if key == "lot_size":
        return (
            not isinstance(value, bool)
            and str(value).strip().isdigit()
            and int(value) > 0
        )

    if key == "status":
        return value in {
            "open",
            "closed",
            "upcoming",
            "allotment_due",
            "allotted",
            "listing_due",
            "listed"
        }

    if key == "anchor":
        return isinstance(value, bool)

    return isinstance(value, (str, int, float, bool))



def recalculate(row):
    price = row.get("price")
    gmp = row.get("gmp_value")
    lot = row.get("lot_size")

    row["estimated_listing_price"] = estimated_listing_price(price, gmp)
    row["estimated_listing_premium"] = estimated_listing_premium(price, gmp)
    row["lot_investment"] = lot_investment(price, lot)

    row["closing_soon"] = is_closing_soon(
        row.get("open_date"),
        row.get("close_date"),
        row.get("listing_date")
    )


def synchronize(existing):
    dashboard = load("dashboard.json")
    manifest = load("manifest.json")

    lookup = {
        company_identity(row["company"]): row
        for row in existing
    }

    fields = set(FIELDS.values()) | {
        "estimated_listing_price",
        "estimated_listing_premium",
        "lot_investment",
        "closing_soon"
    }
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
    dashboard["count"] = len(dashboard["ipos"])

    for row in dashboard["ipos"]:
        row["closing_soon"] = is_closing_soon(
            row.get("open_date"),
            row.get("close_date"),
            row.get("listing_date")
        )

    dashboard["closing_soon_count"] = sum(
        row.get("closing_soon") is True
        for row in dashboard["ipos"]
    )

    print("Dashboard closing soon:", dashboard["closing_soon_count"])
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



def discover_new_ipos(existing, lookup):
    from app.market_calculations import today_india, parse_ipo_date

    today = today_india()

    known = {
        company_identity(row["company"])
        for row in existing
    }

    candidates = []

    for key, source in lookup.items():
        if not key or key in known:
            continue

        status = source.get("status")
        listing = parse_ipo_date(source.get("listing_date"))

        if listing is None or listing < today:
            continue

        if status not in {
            "open", "upcoming", "closed",
            "allotment_due", "allotted", "listing_due"
        }:
            continue

        if not valid("price", source.get("price")):
            continue

        row = {
            "company": source["matched_name"],
            "sub_qib": None,
            "sub_nii": None,
            "sub_retail": None,
            "star_rating": None,
            "verdict": None,
            "confidence": None,
            "fetched_at": None
        }

        for src, dest in FIELDS.items():
            value = source.get(src)

            if src in {
                "source", "retrieved_at", "as_of",
                "pct", "range_low", "range_high",
                "rating_flames"
            } and not valid("value", source.get("value")):
                continue

            if valid(src, value):
                row[dest] = int(value) if src == "lot_size" else value

        recalculate(row)

        json.dumps(row, allow_nan=False)

        candidates.append(row)
        known.add(key)

        print("DISCOVERED:", row["company"], "|", status)

    return candidates



def register_new_companies(candidates):
    import hashlib
    from urllib.parse import quote

    manifest = load("manifest.json")
    endpoints = dict(manifest["endpoints"])
    generated = {}

    original_count = len(endpoints)

    for row in candidates:
        company = row["company"]
        identity = company_identity(company)

        file_id = hashlib.sha256(
            company.encode("utf-8")
        ).hexdigest()[:16]

        payloads = {
            "analysis": dict(row),

            "financials": {
                "company": company,
                "available": False,
                "financials": [],
                "valuation": {},
                "financial_health": {},
                "peer_valuation": {},
                "source": None,
                "source_url": None
            },

            "history": {
                "company": company,
                "analytics": {},
                "gmp_history": [],
                "subscription_history": []
            },

            "subscription-trends": {
                "company": company,
                "history": [],
                "summary": {},
                "snapshot_count": 0,
                "independently_verified": False
            }
        }

        for kind, payload in payloads.items():
            filename = f"{file_id}-{kind}.json"
            target = f"/data/companies/{filename}"

            if (DATA / "companies" / filename).exists():
                raise RuntimeError("Existing company file: " + filename)

            if target in generated:
                raise RuntimeError("Duplicate generated file: " + target)

            suffix = "" if kind == "analysis" else "/" + kind

            for name in {company, identity}:
                route = "/api/ipo/" + quote(name, safe="") + suffix

                if route in endpoints and endpoints[route] != target:
                    raise RuntimeError("API route conflict: " + route)

                endpoints[route] = target

            json.dumps(payload, allow_nan=False)
            generated[target] = payload

        print("API REGISTERED:", company)

    print("\n=== API REGISTRATION TEST ===")
    print("New companies:", len(candidates))
    print("New JSON files:", len(generated))
    print("Existing API routes:", original_count)
    print("New API routes:", len(endpoints) - original_count)
    print("Projected API routes:", len(endpoints))
    print("Filtered routes preserved:", len(manifest["filtered_endpoints"]))
    print("API registration: PASS")

    return endpoints, generated




def synchronize_market_histories(existing, lookup):

    from app.history_calculations import (
        synchronize_company_history,
        normalize_timestamp
    )

    manifest = load("manifest.json")
    endpoints = manifest["endpoints"]

    from urllib.parse import quote

    tested = 0
    gmp_count = 0
    sub_count = 0
    skipped = 0
    prepared = {}

    for row in existing:

        company = row["company"]
        market = lookup.get(company_identity(company))

        if not market:
            skipped += 1
            continue

        timestamp = market.get("retrieved_at")

        if normalize_timestamp(timestamp) is None:
            skipped += 1
            continue

        route = "/api/ipo/" + quote(company, safe="")

        history_target = endpoints.get(route + "/history")
        trends_target = endpoints.get(route + "/subscription-trends")

        if not history_target or not trends_target:
            skipped += 1
            continue

        history = load(history_target.removeprefix("/data/"))
        trends = load(trends_target.removeprefix("/data/"))

        if company_identity(history.get("company")) != company_identity(company):
            raise RuntimeError("History identity mismatch: " + company)

        if company_identity(trends.get("company")) != company_identity(company):
            raise RuntimeError("Subscription identity mismatch: " + company)

        gmp, sub = synchronize_company_history(
            history,
            trends,
            market,
            timestamp
        )

        json.dumps(history, allow_nan=False)
        json.dumps(trends, allow_nan=False)

        prepared[history_target] = history
        prepared[trends_target] = trends

        gmp_count += int(gmp)
        sub_count += int(sub)
        tested += 1

        print("HISTORY SYNC:", company,
              "| GMP:", int(gmp),
              "| Subscription:", int(sub))

    print("\n=== LIVE HISTORY SYNCHRONIZATION ===")
    print("Companies synchronized:", tested)
    print("GMP observations prepared:", gmp_count)
    print("Subscription observations prepared:", sub_count)
    print("Historical JSON files prepared:", len(prepared))
    print("Companies skipped:", skipped)

    if skipped or tested != len(existing):
        raise RuntimeError("Incomplete history synchronization")

    print("Historical synchronization: PASS")

    return prepared




def initialize_new_histories(candidates, lookup, endpoints, generated):

    from urllib.parse import quote
    from app.history_calculations import (
        synchronize_company_history,
        normalize_timestamp
    )

    gmp_count = 0
    sub_count = 0
    initialized = 0

    for row in candidates:

        company = row["company"]
        market = lookup.get(company_identity(company))

        if not market:
            raise RuntimeError("Missing source: " + company)

        timestamp = market.get("retrieved_at")

        if normalize_timestamp(timestamp) is None:
            raise RuntimeError("Invalid retrieval time: " + company)

        route = "/api/ipo/" + quote(company, safe="")

        hp = endpoints[route + "/history"]
        tp = endpoints[route + "/subscription-trends"]

        history = generated[hp]
        trends = generated[tp]

        gmp, sub = synchronize_company_history(
            history,
            trends,
            market,
            timestamp
        )

        json.dumps(history, allow_nan=False)
        json.dumps(trends, allow_nan=False)

        gmp_count += int(gmp)
        sub_count += int(sub)
        initialized += 1

        print(
            "INITIALIZED:", company,
            "| GMP:", int(gmp),
            "| Subscription:", int(sub)
        )

    print("\n=== NEW COMPANY HISTORY ===")
    print("Companies initialized:", initialized)
    print("Initial GMP observations:", gmp_count)
    print("Initial subscription observations:", sub_count)

    assert initialized == len(candidates)

    print("New company history initialization: PASS")






def consolidate_status_aliases(companies):

    from app.history_calculations import normalize_timestamp

    approved = {
        "govindah nutrition": 178,
        "atomberg technologies": 127,
        "incred holdings": 130,
        "oyo": 13,
        "sobo films holdings": 81,
        "aditya creative ornaments": 106,
        "veritas finance": 351
    }

    before = sum(len(c["history"]) for c in companies)
    merged = 0

    for identity, price in approved.items():

        matches = [
            c for c in companies
            if company_identity(c.get("company")) == identity
        ]

        if len(matches) != 2:
            continue

        points = [
            dict(point)
            for c in matches
            for point in c["history"]
        ]

        if not points:
            continue

        if any(p.get("issue_price") != price for p in points):
            continue

        timestamps = [
            normalize_timestamp(p.get("date"))
            for p in points
        ]

        if any(t is None for t in timestamps):
            continue

        if len(set(timestamps)) != len(timestamps):
            continue

        span = max(timestamps) - min(timestamps)

        if span.total_seconds() > 7 * 86400:
            continue

        aliases = [
            c.get("identity", "")
            for c in matches
        ]

        bases = {
            a.rsplit(" ", 1)[0]
            for a in aliases
        }

        if len(bases) != 1:
            continue

        if not all(
            a.rsplit(" ", 1)[-1] in ("o", "c", "u")
            for a in aliases
        ):
            continue

        points.sort(
            key=lambda p: normalize_timestamp(p["date"])
        )

        entry = {
            "company": matches[0]["company"],
            "identity": identity,
            "legacy_identities": aliases,
            "identity_match_verified": False,
            "history": points
        }

        companies[:] = [
            c for c in companies
            if c not in matches
        ]

        companies.append(entry)

        merged += 1

        print(
            "CONSOLIDATED:", entry["company"],
            "| Observations preserved:", len(points)
        )

    after = sum(len(c["history"]) for c in companies)

    assert before == after, "Historical observation loss"

    print("Identity groups consolidated:", merged)
    print("Historical observations preserved:", after)
    print("Historical observation loss:", before - after)

    return merged


def synchronize_global_gmp(rows, lookup):

    from app.history_calculations import (
        build_gmp_movement,
        normalize_timestamp,
        valid_number
    )
    from zoneinfo import ZoneInfo

    history = load("gmp-history.json")
    movements = load("gmp-movements.json")

    companies = history["companies"]
    consolidate_status_aliases(companies)
    events = movements["events"]

    added = 0
    movement_count = 0
    skipped = 0

    for row in rows:

        company = row["company"]
        identity = company_identity(company)

        if not identity or not any(c.isalpha() for c in identity):
            print("GLOBAL SKIP:", company, "| Reason: Invalid company identity")
            skipped += 1
            continue

        if company.strip().startswith(("\u20b9", "$")):
            print("GLOBAL SKIP:", company, "| Reason: Invalid company name")
            skipped += 1
            continue

        market = lookup.get(identity)

        if not market:
            print("GLOBAL SKIP:", company, "| Reason: Missing market source")
            skipped += 1
            continue

        value = market.get("value")
        timestamp = normalize_timestamp(market.get("retrieved_at"))

        if not valid_number(value) or timestamp is None:
            print("GLOBAL SKIP:", company, "| Reason: Missing GMP or retrieval timestamp")
            skipped += 1
            continue

        if timestamp > datetime.now(timezone.utc):
            print("GLOBAL SKIP:", company, "| Reason: Future retrieval timestamp")
            skipped += 1
            continue

        matches = [
            item for item in companies
            if company_identity(item.get("company")) == identity
        ]

        if len(matches) > 1:
            print("GLOBAL SKIP:", company, "| Reason: Ambiguous historical identity")
            skipped += 1
            continue

        if matches:
            entry = matches[0]
        else:
            entry = {
                "company": company,
                "identity": identity,
                "history": []
            }
            companies.append(entry)

        points = entry["history"]

        times = [
            normalize_timestamp(point.get("date"))
            for point in points
        ]

        if any(t is None for t in times):
            print("GLOBAL SKIP:", company, "| Reason: Invalid legacy historical timestamp")
            skipped += 1
            continue

        if times and timestamp <= max(times):
            continue

        previous = (
            points[times.index(max(times))].get("gmp")
            if times else None
        )

        change = (
            round(value - previous, 2)
            if valid_number(previous) else None
        )

        price = market.get("price")
        lot = market.get("lot_size")

        try:
            lot = int(lot)
            if lot <= 0:
                lot = None
        except (ValueError, TypeError, OverflowError):
            lot = None

        price = (
            price if valid_number(price) and price > 0
            else None
        )

        local_time = timestamp.astimezone(
            ZoneInfo("Asia/Kolkata")
        )

        point = {
            "date": local_time.isoformat(),
            "display_date": local_time.strftime(
                "%d %b %Y, %I:%M %p"
            ),
            "gmp": value,
            "gmp_pct": (
                round(value / price * 100, 2)
                if price else None
            ),
            "issue_price": price,
            "estimated_listing_price": (
                round(price + value, 2)
                if price else None
            ),
            "lot_size": lot,
            "lot_premium": (
                round(value * lot, 2)
                if lot else None
            ),
            "previous_gmp": previous,
            "change": change,
            "trend": (
                "Initial" if change is None
                else "Up" if change > 0
                else "Down" if change < 0
                else "Unchanged"
            )
        }

        points.append(point)
        added += 1

        event = build_gmp_movement(
            company, identity, previous,
            value, timestamp.isoformat()
        )

        if event:
            duplicate = any(
                company_identity(e.get("company")) == identity
                and normalize_timestamp(e.get("recorded_at")) == timestamp
                for e in events
            )

            if not duplicate:
                events.insert(0, event)
                movement_count += 1

    history["company_count"] = len(companies)

    history["event_count"] = sum(
        len(c["history"]) for c in companies
    )

    movements["count"] = len(events)

    movements["increases"] = sum(
        e.get("direction") == "increase"
        for e in events
    )

    movements["decreases"] = sum(
        e.get("direction") == "decrease"
        for e in events
    )

    json.dumps(history, allow_nan=False)
    json.dumps(movements, allow_nan=False)

    print("\n=== GLOBAL GMP SYNCHRONIZATION ===")
    print("Companies covered:", len(companies))
    print("New observations prepared:", added)
    print("New movement events:", movement_count)
    print("Total historical observations:", history["event_count"])
    print("Total movement events:", movements["count"])
    print("Skipped records:", skipped)
    print("Global GMP synchronization: PASS")

    return {
        "/data/gmp-history.json": history,
        "/data/gmp-movements.json": movements
    }


from app.market_calculations import parse_ipo_date



def validate_dataset_consistency(prepared, endpoints):

    from urllib.parse import quote

    ipos = prepared["/data/ipos.json"]
    dashboard = prepared["/data/dashboard.json"]

    fields = (
        "price", "gmp_value", "gmp_pct",
        "sub_overall", "status", "listing_date"
    )

    issues = []

    for row in ipos:

        company = row["company"]
        route = "/api/ipo/" + quote(company, safe="")

        matches = [
            r for r in dashboard["ipos"]
            if r["company"] == company
            and r.get("listing_date") == row.get("listing_date")
        ]

        if len(matches) != 1:
            issues.append((company, "Ambiguous dashboard record"))
            continue

        dash = matches[0]

        target = endpoints.get(route)
        analysis = prepared.get(target)

        if analysis is None:
            issues.append((company, "Missing analysis"))
            continue

        for field in fields:

            if row.get(field) != dash.get(field):
                issues.append(
                    (company, field, "Dashboard mismatch")
                )

            if row.get(field) != analysis.get(field):
                issues.append(
                    (company, field, "Analysis mismatch")
                )

        for suffix in (
            "/history",
            "/financials",
            "/subscription-trends"
        ):
            if route + suffix not in endpoints:
                issues.append(
                    (company, "Missing " + suffix)
                )

    print("Companies checked:", len(ipos))
    print("Consistency issues:", len(issues))

    for issue in issues:
        print("ISSUE:", issue)

    if issues:
        raise RuntimeError("Dataset consistency failed")

    print("Dataset consistency: PASS")


def validate_market_freshness(existing, lookup):
    from app.history_calculations import normalize_timestamp
    from datetime import datetime, timezone, timedelta

    now = datetime.now(timezone.utc)
    previous = {
        company_identity(str(row.get("company", ""))): row
        for row in existing
    }

    rejected = []

    for key, source in lookup.items():
        incoming = normalize_timestamp(source.get("retrieved_at"))

        if incoming is None:
            rejected.append((key, "Invalid retrieval timestamp"))
            continue

        if incoming > now + timedelta(minutes=2):
            rejected.append((key, "Future retrieval timestamp"))
            continue

        if now - incoming > timedelta(hours=3):
            rejected.append((key, "Expired retrieval timestamp"))
            continue

        old = previous.get(key, {})
        old_time = normalize_timestamp(old.get("gmp_retrieved_at"))

        if old_time is not None and incoming <= old_time:
            rejected.append((key, "Older or repeated retrieval"))

    if rejected:
        for company, reason in rejected:
            print("FRESHNESS REJECTED:", company, "|", reason)

        raise RuntimeError(
            "Freshness validation failed; previous dataset preserved"
        )

    print("Market retrieval timestamps checked:", len(lookup))
    print("Expired retrievals: 0")
    print("Future retrievals: 0")
    print("Older or repeated retrievals: 0")
    print("Market freshness validation: PASS")


def validate_provider_observations(existing, lookup):

    from app.market_calculations import classify_gmp_freshness
    from app.history_calculations import normalize_timestamp

    checked = 0
    rejected = []

    for row in existing:

        key = company_identity(str(row.get("company", "")))
        source = lookup.get(key)

        if source is None:
            continue

        if not valid("value", source.get("value")):
            continue

        old = classify_gmp_freshness(
            row.get("gmp_as_of"),
            row.get("gmp_retrieved_at")
        )

        new = classify_gmp_freshness(
            source.get("as_of"),
            source.get("retrieved_at")
        )

        old_time = normalize_timestamp(old["gmp_reported_at"])
        new_time = normalize_timestamp(new["gmp_reported_at"])

        checked += 1

        if new["gmp_freshness"] in (
            "unknown", "invalid_future", "stale"
        ):
            rejected.append((key, new["gmp_freshness"]))
            continue

        if old_time is not None and new_time is not None:
            if new_time < old_time:
                rejected.append((key, "Older provider observation"))

            elif new_time == old_time:
                if row.get("gmp_value") != source.get("value"):
                    rejected.append(
                        (key, "Conflicting value at same timestamp")
                    )

    print("Provider observations checked:", checked)
    print("Rejected provider observations:", len(rejected))

    for company, reason in rejected:
        print("PROVIDER REJECTED:", company, "|", reason)

    if rejected:
        raise RuntimeError(
            "Provider observation validation failed"
        )

    print("Provider overwrite protection: PASS")


def enforce_data_source_policy():

    registry_path = Path(__file__).resolve().parent / "data_sources.json"

    registry = json.loads(
        registry_path.read_text(encoding="utf-8")
    )

    budget = registry["budget"]

    if budget["maximum_monthly_cost"] != 0:
        raise RuntimeError("Non-zero budget rejected")

    if budget["paid_services_allowed"] is not False:
        raise RuntimeError("Paid services rejected")

    providers = {
        row["name"]: row
        for row in registry["providers"]
    }

    provider = providers.get("InvestorGain", {})

    if (
        provider.get("enabled") is not True
        or provider.get("status") != "approved"
    ):
        print("Market refresh paused: provider not approved")
        print("Existing dataset preserved")
        print("Additional API requests: NONE")
        raise SystemExit(0)

    print("Data-source policy: PASS")


def main():
    enforce_data_source_policy()
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--stage", action="store_true")
    args = parser.parse_args()

    if args.stage and args.dry_run:
        parser.error("Choose either --stage or --dry-run")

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

    validate_market_freshness(existing, lookup)
    validate_provider_observations(existing, lookup)

    for row in existing:
        key = company_identity(str(row.get("company", "")))
        source = lookup.get(key)

        if source is None:
            unmatched += 1
            continue

        changes = 0

        for src, dest in FIELDS.items():
            value = source.get(src)

            if src in {
                "source", "retrieved_at", "as_of",
                "pct", "range_low", "range_high",
                "rating_flames"
            } and not valid("value", source.get("value")):
                continue

            if src == "lot_size" and valid(src, value):
                value = int(value)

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

    for row in existing:
        recalculate(row)

    print("Derived market calculations: UPDATED")
    synchronize(existing)

    candidates = discover_new_ipos(existing, lookup)

    from app.market_calculations import classify_gmp_freshness

    for candidate in candidates:

        freshness = classify_gmp_freshness(
            candidate.get("gmp_as_of"),
            candidate.get("gmp_retrieved_at")
        )

        if freshness["gmp_freshness"] in (
            "unknown", "invalid_future", "stale"
        ):
            raise RuntimeError(
                "New IPO freshness rejected: "
                + candidate["company"]
            )

        candidate.update(freshness)

    print("New IPO freshness checked:", len(candidates))
    print("New IPO freshness protection: PASS")

    endpoints, generated = register_new_companies(candidates)
    initialize_new_histories(
        candidates, lookup, endpoints, generated
    )
    historical = synchronize_market_histories(
        existing, lookup
    )

    global_market = synchronize_global_gmp(
        existing + candidates, lookup
    )

    manifest = load("manifest.json")
    manifest["endpoints"] = endpoints

    prepared = {}

    for batch in (generated, historical, global_market):

        conflicts = set(prepared).intersection(batch)

        if conflicts:
            raise RuntimeError(
                f"Conflicting output paths: {conflicts}"
            )

        prepared.update(batch)

    dashboard = load("dashboard.json")

    current = {
        company_identity(row["company"]): row
        for row in existing + candidates
    }

    consistent_fields = (
        "price",
        "gmp_value",
        "gmp_pct",
        "sub_overall",
        "status",
        "listing_date"
    )

    for row in current.values():
        for field in consistent_fields:
            row.setdefault(field, None)

    dashboard_matches = set()

    for row in dashboard["ipos"]:

        identity = company_identity(row["company"])
        latest = current.get(identity)

        if latest is None:
            continue

        if parse_ipo_date(row.get("listing_date")) != parse_ipo_date(
            latest.get("listing_date")
        ):
            continue

        row.update(latest)

        for field in consistent_fields:
            row[field] = latest.get(field)
        dashboard_matches.add(identity)

    for identity, row in current.items():

        if identity not in dashboard_matches:
            dashboard["ipos"].append(dict(row))

    for row in dashboard["ipos"]:
        recalculate(row)

    dashboard["count"] = len(dashboard["ipos"])

    dashboard["closing_soon_count"] = sum(
        bool(row.get("closing_soon"))
        for row in dashboard["ipos"]
    )

    prepared["/data/dashboard.json"] = dashboard

    analysis_count = 0

    for path in sorted(
        (DATA / "companies").glob("*-analysis.json")
    ):

        row = json.loads(
            path.read_text(encoding="utf-8")
        )

        identity = company_identity(row.get("company"))
        latest = current.get(identity)

        if latest is None:
            continue

        if parse_ipo_date(row.get("listing_date")) != parse_ipo_date(
            latest.get("listing_date")
        ):
            raise RuntimeError(
                f"Offering date mismatch: {identity}"
            )

        row.update(latest)

        for field in consistent_fields:
            row[field] = latest.get(field)

        target = "/data/companies/" + path.name

        if target in prepared:
            raise RuntimeError(
                f"Duplicate analysis target: {target}"
            )

        prepared[target] = row
        analysis_count += 1

    assert analysis_count == len(existing)

    print("Dashboard records prepared:", dashboard["count"])
    print("Dashboard closing soon:", dashboard["closing_soon_count"])
    print("Existing analysis files prepared:", analysis_count)
    print("Dashboard staging: PASS")
    print("Company analysis staging: PASS")

    from app.market_calculations import classify_gmp_freshness
    from collections import Counter

    freshness_counts = Counter()

    for row in existing + candidates:

        freshness = classify_gmp_freshness(
            row.get("gmp_as_of"),
            row.get("gmp_retrieved_at")
        )

        row.update(freshness)

        freshness_counts[freshness["gmp_freshness"]] += 1

    for row in dashboard["ipos"]:

        row.update(
            classify_gmp_freshness(
                row.get("gmp_as_of"),
                row.get("gmp_retrieved_at")
            )
        )

    for target, payload in prepared.items():

        if target.endswith("-analysis.json"):

            payload.update(
                classify_gmp_freshness(
                    payload.get("gmp_as_of"),
                    payload.get("gmp_retrieved_at")
                )
            )

    print("GMP freshness indicators: INTEGRATED")

    for status in (
        "recent", "delayed", "stale",
        "unknown", "invalid_future"
    ):
        print("GMP", status + ":", freshness_counts[status])

    if freshness_counts["invalid_future"]:
        raise RuntimeError("Invalid provider timestamps detected")

    prepared["/data/ipos.json"] = existing + candidates
    prepared["/data/manifest.json"] = manifest

    total_bytes = 0

    for target, payload in prepared.items():

        if not target.startswith("/data/"):
            raise RuntimeError(
                f"Invalid output path: {target}"
            )

        if ".." in target.split("/"):
            raise RuntimeError(
                f"Unsafe output path: {target}"
            )

        encoded = json.dumps(
            payload,
            ensure_ascii=False,
            allow_nan=False
        ).encode("utf-8")

        total_bytes += len(encoded)

    for route, target in endpoints.items():

        if target in prepared:
            continue

        if not target.startswith("/data/"):
            raise RuntimeError(
                f"Invalid endpoint target: {target}"
            )

        if not (DATA / target.removeprefix("/data/")).is_file():
            raise RuntimeError(
                f"Missing endpoint target: {route}"
            )

    print("\n=== PRODUCTION DATA PREPARATION ===")
    print("Current IPOs prepared:", len(existing + candidates))
    print("New company files:", len(generated))
    print("Historical files:", len(historical))
    print("Global market files:", len(global_market))
    print("Total prepared files:", len(prepared))
    print("API endpoint routes:", len(endpoints))
    print("Prepared data KB:", round(total_bytes / 1024, 2))
    print("JSON validation: PASS")
    print("Endpoint integrity: PASS")
    validate_dataset_consistency(prepared, endpoints)
    print("Production staging: PASS")

    print("\n=== AUTOMATIC DISCOVERY ===")
    print("Existing IPOs:", len(existing))
    print("New eligible IPOs:", len(candidates))
    print("Projected total:", len(existing) + len(candidates))
    print("New IPO publishing: DISABLED")

    if args.stage:

        import tempfile
        import shutil

        stage = Path(
            tempfile.mkdtemp(prefix="ipoquant-stage-")
        )

        staged_data = stage / "data"

        shutil.copytree(DATA, staged_data)

        for target, payload in prepared.items():

            destination = stage / target.lstrip("/")

            if not destination.resolve().is_relative_to(
                staged_data.resolve()
            ):
                raise RuntimeError("Unsafe staging destination")

            destination.parent.mkdir(
                parents=True,
                exist_ok=True
            )

            destination.write_text(
                json.dumps(
                    payload,
                    ensure_ascii=False,
                    allow_nan=False,
                    indent=2
                ),
                encoding="utf-8"
            )

        validated = 0

        for path in staged_data.rglob("*.json"):

            json.loads(
                path.read_text(encoding="utf-8")
            )

            validated += 1

        staged_manifest = json.loads(
            (staged_data / "manifest.json").read_text(
                encoding="utf-8"
            )
        )

        routes = dict(staged_manifest["endpoints"])
        routes.update(
            staged_manifest.get("filtered_endpoints", {})
        )

        for route, target in routes.items():

            destination = stage / target.lstrip("/")

            if not destination.resolve().is_relative_to(
                staged_data.resolve()
            ):
                raise RuntimeError("Unsafe endpoint target")

            if not destination.is_file():
                raise RuntimeError(
                    f"Missing staged endpoint: {route}"
                )

        print("\n=== FILE STAGING RESULTS ===")
        print("Staging directory:", stage)
        print("Updated files written:", len(prepared))
        print("Total JSON files validated:", validated)
        print("Total routes validated:", len(routes))
        github_output = os.environ.get("GITHUB_OUTPUT")

        if github_output:
            with open(
                github_output, "a", encoding="utf-8"
            ) as output:
                output.write(f"stage_dir={stage}\n")

        print("Persistent output registration: PASS")

        print("File writing: PASS")
        print("Complete dataset validation: PASS")
        print("Original data files modified: NONE")
        print("Production publishing: DISABLED")

        return

    if args.dry_run:
        print("Dry run: PASS")
        print("Files modified: NONE")
        return

    raise RuntimeError("Publishing disabled until integration validation")

if __name__ == "__main__":
    main()
