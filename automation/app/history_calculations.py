
import math
from app.momentum import analyze_gmp_momentum

def valid_number(value):
    return (
        isinstance(value, (int, float))
        and not isinstance(value, bool)
        and math.isfinite(value)
    )

def build_gmp_summary(points):
    points = [
        p for p in points
        if valid_number(p.get("value"))
    ]

    values = [p["value"] for p in points]

    current = values[-1] if values else None
    previous = values[-2] if len(values) > 1 else None

    change = (
        round(current - previous, 2)
        if previous is not None else None
    )

    trend = "insufficient_data"

    if change is not None:
        trend = (
            "rising" if change > 0
            else "falling" if change < 0
            else "unchanged"
        )

    return {
        "gmp_history": points,
        "current_gmp": current,
        "previous_gmp": previous,
        "high_gmp": max(values) if values else None,
        "low_gmp": min(values) if values else None,
        "gmp_change": change,
        "total_gmp_change": (
            round(values[-1] - values[0], 2)
            if len(values) > 1 else None
        ),
        "gmp_snapshot_count": len(values),
        "gmp_trend": trend,
        "gmp_momentum": analyze_gmp_momentum(points)
    }


def build_subscription_summary(history):
    summary = {}

    for key in ("overall", "qib", "nii", "retail"):

        observations = [
            r for r in history
            if valid_number(r.get(key))
            and r[key] >= 0
        ]

        latest = observations[-1] if observations else None

        previous = (
            observations[-2]
            if len(observations) > 1 else None
        )

        summary[key] = {
            "latest": latest[key] if latest else None,
            "previous": previous[key] if previous else None,
            "change": (
                round(latest[key] - previous[key], 4)
                if latest and previous else None
            ),
            "observations": len(observations),
            "timestamp": latest["timestamp"] if latest else None
        }

    return summary


from datetime import datetime, timezone

def normalize_timestamp(value):
    if not value:
        return None

    try:
        dt = datetime.fromisoformat(
            str(value).replace("Z", "+00:00")
        )

        if dt.tzinfo is None:
            return None

        return dt.astimezone(timezone.utc)

    except (ValueError, TypeError, OverflowError):
        return None


def append_gmp_snapshot(history, value, timestamp):

    if not valid_number(value):
        return False

    observed = normalize_timestamp(timestamp)

    if observed is None:
        return False

    if observed > datetime.now(timezone.utc):
        return False

    timestamps = [
        normalize_timestamp(p.get("fetched_at"))
        for p in history
    ]

    if any(t is None for t in timestamps):
        return False

    if timestamps and observed <= max(timestamps):
        return False

    history.append({
        "fetched_at": observed.isoformat(),
        "value": value
    })

    return True


def append_subscription_snapshot(history, values, timestamp):

    observed = normalize_timestamp(timestamp)

    if observed is None:
        return False

    if observed > datetime.now(timezone.utc):
        return False

    record = {"timestamp": observed.isoformat()}

    for key in ("overall", "qib", "nii", "retail"):
        value = values.get(key)

        record[key] = (
            value if valid_number(value) and value >= 0
            else None
        )

    if all(record[k] is None for k in (
        "overall", "qib", "nii", "retail"
    )):
        return False

    timestamps = [
        normalize_timestamp(p.get("timestamp"))
        for p in history
    ]

    if any(t is None for t in timestamps):
        return False

    if timestamps and observed <= max(timestamps):
        return False

    history.append(record)

    return True



def normalize_legacy_subscription(history):

    normalized = []

    for point in history:
        row = dict(point)

        dt = datetime.fromisoformat(
            str(row["timestamp"]).replace("Z", "+00:00")
        )

        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)

        row["timestamp"] = dt.astimezone(
            timezone.utc
        ).isoformat()

        normalized.append(row)

    normalized.sort(key=lambda r: r["timestamp"])

    return normalized


def synchronize_company_history(
    history, trends, market, observed_at
):

    gmp = list(history.get("gmp_history", []))

    subscription = normalize_legacy_subscription(
        trends.get("history", [])
    )

    gmp_added = append_gmp_snapshot(
        gmp,
        market.get("value"),
        observed_at
    )

    subscription_added = append_subscription_snapshot(
        subscription,
        {
            "overall": market.get("subscription_overall"),
            "qib": market.get("subscription_qib"),
            "nii": market.get("subscription_nii"),
            "retail": market.get("subscription_retail")
        },
        observed_at
    )

    history["gmp_history"] = gmp

    analytics = history.setdefault("analytics", {})
    analytics.update(build_gmp_summary(gmp))

    trends["history"] = subscription
    trends["summary"] = build_subscription_summary(subscription)
    trends["snapshot_count"] = len(subscription)
    trends["independently_verified"] = False

    if subscription_added:

        points = [
            {
                "fetched_at": r["timestamp"],
                "value": r["overall"]
            }
            for r in subscription
            if valid_number(r.get("overall"))
        ]

        merged = {}

        for point in history.get("subscription_history", []):

            timestamp = normalize_timestamp(
                point.get("fetched_at")
            )

            if timestamp is None:
                raise ValueError(
                    "Invalid historical subscription timestamp"
                )

            merged[timestamp] = dict(point)

        for point in points:

            timestamp = normalize_timestamp(
                point["fetched_at"]
            )

            if timestamp in merged:

                previous = merged[timestamp].get("value")

                if previous != point["value"]:
                    raise ValueError(
                        "Conflicting subscription observation"
                    )

            else:
                merged[timestamp] = point

        points = [
            merged[t] for t in sorted(merged)
        ]

        history["subscription_history"] = points
        analytics["subscription_history"] = points

        values = [r["value"] for r in points]

        analytics["current_subscription"] = (
            values[-1] if values else None
        )

        analytics["previous_subscription"] = (
            values[-2] if len(values) > 1 else None
        )

        analytics["subscription_change"] = (
            round(values[-1] - values[-2], 4)
            if len(values) > 1 else None
        )

        analytics["subscription_change_total"] = (
            round(values[-1] - values[0], 4)
            if len(values) > 1 else None
        )

        analytics["subscription_snapshot_count"] = len(values)

        analytics["category_subscription_history"] = [
            {
                "fetched_at": r["timestamp"],
                **{
                    k: r.get(k)
                    for k in ("overall", "qib", "nii", "retail")
                }
            }
            for r in subscription
        ]

        # Remove stale intelligence until recalculated.
        from app.subscription_intelligence import analyze_subscription

        analytics["subscription_intelligence"] = analyze_subscription(
            analytics["category_subscription_history"]
        )

    return gmp_added, subscription_added



def build_gmp_movement(company, identity, previous, current, timestamp):

    if not valid_number(previous):
        return None

    if not valid_number(current):
        return None

    observed = normalize_timestamp(timestamp)

    if observed is None:
        return None

    change = round(current - previous, 8)

    if change == 0:
        return None

    return {
        "company": company,
        "identity": identity,
        "previous_gmp": previous,
        "current_gmp": current,
        "change": round(change, 2),
        "change_pct": (
            round(change / previous * 100, 2)
            if previous > 0 else None
        ),
        "direction": (
            "increase" if change > 0 else "decrease"
        ),
        "recorded_at": observed.isoformat()
    }
