
from app.data_quality import valid_number
from app.momentum import parse_observation_time


CATEGORIES = ("overall", "qib", "nii", "retail")


def analyze_category(points, category):

    observations = []

    for point in points or []:

        value = valid_number(point.get(category))

        if value is not None:
            observations.append({
                "value": value,
                "fetched_at": point.get("fetched_at")
            })

    values = [p["value"] for p in observations]
    count = len(values)

    result = {
        "current": values[-1] if count else None,
        "first": values[0] if count else None,
        "previous": values[-2] if count >= 2 else None,
        "snapshot_count": count,
        "net_change": None,
        "latest_change": None,
        "growth_pct": None,
        "upward_moves": 0,
        "downward_moves": 0,
        "unchanged_moves": 0,
        "growth_rate_per_hour": None,
        "acceleration_per_hour_squared": None,
        "trend": "insufficient_data",
        "warnings": []
    }

    if count < 2:
        return result

    changes = [
        round(values[i] - values[i - 1], 8)
        for i in range(1, count)
    ]

    upward = sum(c > 0 for c in changes)
    downward = sum(c < 0 for c in changes)
    unchanged = sum(c == 0 for c in changes)

    net = values[-1] - values[0]

    if upward and downward:
        trend = "mixed"
    elif upward:
        trend = "rising"
    elif downward:
        trend = "falling"
    else:
        trend = "stable"

    result.update({
        "net_change": round(net, 4),
        "latest_change": round(changes[-1], 4),
        "growth_pct": (
            round(net / values[0] * 100, 2)
            if values[0] > 0 else None
        ),
        "upward_moves": upward,
        "downward_moves": downward,
        "unchanged_moves": unchanged,
        "trend": trend
    })

    if downward:
        result["warnings"].append(
            "Subscription decreased; possible bid withdrawal, "
            "source correction or reporting difference."
        )

    times = [
        parse_observation_time(p["fetched_at"])
        for p in observations
    ]

    if all(t is not None for t in times):

        hours = [
            (times[i] - times[i - 1]).total_seconds() / 3600
            for i in range(1, count)
        ]

        if all(h > 0 for h in hours):

            rates = [
                change / hour
                for change, hour in zip(changes, hours)
            ]

            result["growth_rate_per_hour"] = round(
                rates[-1], 4
            )

            if len(rates) >= 2:

                midpoint_hours = (
                    hours[-1] + hours[-2]
                ) / 2

                result["acceleration_per_hour_squared"] = round(
                    (rates[-1] - rates[-2]) / midpoint_hours,
                    4
                )

        else:
            result["warnings"].append(
                "Duplicate or unordered observation timestamps."
            )

    return result


def analyze_subscription(points):

    points = list(points or [])

    categories = {
        category: analyze_category(points, category)
        for category in CATEGORIES
    }

    latest = points[-1] if points else {}

    available = {
        category: valid_number(latest.get(category))
        for category in ("qib", "nii", "retail")
    }

    available = {
        key: value
        for key, value in available.items()
        if value is not None
    }

    highest = None

    if len(available) == 3:

        maximum = max(available.values())

        leaders = [
            key for key, value in available.items()
            if value == maximum
        ]

        if len(leaders) == 1:
            highest = leaders[0]

    return {
        "categories": categories,
        "highest_subscription_category": highest,
        "available_categories": len(available),
        "category_coverage_pct": round(
            len(available) / 3 * 100, 2
        ),
        "latest_category_values": available,
        "overall_fully_subscribed": (
            categories["overall"]["current"] >= 1
            if categories["overall"]["current"] is not None
            else None
        )
    }
