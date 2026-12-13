
import math
from statistics import pstdev



from datetime import datetime, timezone


def parse_observation_time(value):

    if not value:
        return None

    try:
        timestamp = datetime.fromisoformat(
            str(value).replace("Z", "+00:00")
        )

        if timestamp.tzinfo is None:
            return None

        return timestamp.astimezone(timezone.utc)

    except (ValueError, TypeError, OverflowError):
        return None


def analyze_observation_period(points):

    observations = []

    for point in points or []:

        raw = point.get("value")

        if raw is None or isinstance(raw, bool):
            continue

        try:
            value = float(raw)
        except (ValueError, TypeError, OverflowError):
            continue

        if not math.isfinite(value):
            continue

        timestamp = parse_observation_time(
            point.get("fetched_at")
        )

        observations.append((timestamp, value))

    count = len(observations)

    timestamps = [
        t for t, v in observations
        if t is not None
    ]

    result = {
        "first_observed_at": None,
        "latest_observed_at": None,
        "observation_minutes": None,
        "last_movement_at": None,
        "minutes_since_last_movement": None,
        "distinct_gmp_values": len({
            v for t, v in observations
        }),
        "timestamp_coverage_pct": (
            round(len(timestamps) / count * 100, 2)
            if count else 0
        ),
        "evidence_level": "insufficient",
        "evidence_reason": "Insufficient observations"
    }

    movements = sum(
        round(
            observations[i][1] -
            observations[i - 1][1], 8
        ) != 0
        for i in range(1, count)
    )

    if timestamps:

        first = min(timestamps)
        latest = max(timestamps)

        result["first_observed_at"] = first.isoformat()
        result["latest_observed_at"] = latest.isoformat()

        if len(timestamps) >= 2:
            result["observation_minutes"] = round(
                (latest - first).total_seconds() / 60, 2
            )

    if count >= 2:

        if movements == 0:
            result["evidence_level"] = "no_movement"
            result["evidence_reason"] = "No observed GMP changes"

        elif movements < 3:
            result["evidence_level"] = "limited"
            result["evidence_reason"] = "Fewer than three observed changes"

        elif len(timestamps) != count:
            result["evidence_level"] = "limited"
            result["evidence_reason"] = "Incomplete timestamp coverage"

        elif len(set(timestamps)) != count:
            result["evidence_level"] = "limited"
            result["evidence_reason"] = "Repeated observation timestamps"

        elif result["observation_minutes"] < 60:
            result["evidence_level"] = "limited"
            result["evidence_reason"] = "Observation period below one hour"

        else:
            result["evidence_level"] = "multiple_movements"
            result["evidence_reason"] = "Multiple changes across an extended observation period"

    if (
        count >= 2
        and len(timestamps) == count
        and timestamps == sorted(timestamps)
        and len(set(timestamps)) == count
    ):

        last_movement = None

        for i in range(1, count):

            if round(
                observations[i][1] -
                observations[i - 1][1], 8
            ) != 0:
                last_movement = observations[i][0]

        if last_movement is not None:

            result["last_movement_at"] = (
                last_movement.isoformat()
            )

            result["minutes_since_last_movement"] = round(
                (timestamps[-1] - last_movement)
                .total_seconds() / 60, 2
            )

    return result


def analyze_gmp_momentum(points):

    values = []

    for point in points or []:
        raw = point.get("value")

        if raw is None or isinstance(raw, bool):
            continue

        try:
            value = float(raw)
        except (ValueError, TypeError, OverflowError):
            continue

        if math.isfinite(value):
            values.append(value)

    count = len(values)

    result = {
        "snapshot_count": count,
        "movement_count": 0,
        "upward_moves": 0,
        "downward_moves": 0,
        "unchanged_moves": 0,
        "net_change": None,
        "volatility": None,
        "trend_consistency": None,
        "movement_frequency": None,
        "peak_drawdown": None,
        "momentum": "insufficient_data"
    }

    result["observation_quality"] = analyze_observation_period(points)

    if count < 2:
        return result

    changes = [
        round(values[i] - values[i - 1], 8)
        for i in range(1, count)
    ]

    upward = sum(c > 0 for c in changes)
    downward = sum(c < 0 for c in changes)
    unchanged = sum(c == 0 for c in changes)

    movements = upward + downward
    net_change = values[-1] - values[0]

    if movements == 0:
        momentum = "stable"
    elif upward > 0 and downward == 0:
        momentum = "rising"
    elif downward > 0 and upward == 0:
        momentum = "falling"
    else:
        momentum = "mixed"

    peak = max(values)

    result.update({
        "movement_count": movements,
        "upward_moves": upward,
        "downward_moves": downward,
        "unchanged_moves": unchanged,
        "net_change": round(net_change, 2),
        "volatility": round(pstdev(values), 2),
        "trend_consistency": (
            round(max(upward, downward) / movements * 100, 2)
            if movements else None
        ),
        "movement_frequency": round(
            movements / len(changes) * 100, 2
        ),
        "peak_drawdown": round(peak - values[-1], 2),
        "momentum": momentum
    })

    return result
