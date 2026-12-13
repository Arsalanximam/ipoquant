
from collections import defaultdict
from datetime import datetime, timezone
from app.company_identity import company_identity, normalize_ipo_date


DATE_FIELDS = ("open_date", "close_date", "listing_date")


def field(row, key, default=None):
    if isinstance(row, dict):
        return row.get(key, default)
    return getattr(row, key, default)


def observation_time(row):
    value = field(row, "fetched_at")

    try:
        dt = datetime.fromisoformat(
            str(value).replace("Z", "+00:00")
        )

        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)

        return dt.timestamp()

    except (ValueError, TypeError, OverflowError):
        return float("-inf")


def issue_dates(row):
    result = {}

    for key in DATE_FIELDS:
        value = field(row, key)

        if value:
            result[key] = normalize_ipo_date(value)

    return result


def compatible_issue(first, second):

    if company_identity(field(first, "company", "")) != company_identity(field(second, "company", "")):
        return False

    a = issue_dates(first)
    b = issue_dates(second)

    matches = 0

    for key in DATE_FIELDS:

        x = a.get(key)
        y = b.get(key)

        if x and y:

            if x != y:
                return False

            matches += 1

    return matches >= 2


def canonical_market_groups(rows):

    identities = defaultdict(list)

    for row in rows:

        identity = company_identity(
            field(row, "company", "")
        )

        if not identity:
            identity = str(
                field(row, "normalized_name", "")
            )

        identities[identity].append(row)

    result = []

    for identity, candidates in identities.items():

        groups = []

        ordered = sorted(
            candidates,
            key=observation_time,
            reverse=True
        )

        for row in ordered:

            matches = [
                group for group in groups
                if all(
                    compatible_issue(row, member)
                    for member in group
                )
            ]

            if len(matches) == 1:
                matches[0].append(row)
            else:
                groups.append([row])

        result.extend(groups)

    return result


def latest_market_snapshots(rows):

    groups = canonical_market_groups(rows)

    return [
        max(group, key=observation_time)
        for group in groups
    ]
