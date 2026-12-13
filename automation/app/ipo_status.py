
from datetime import datetime, date, timedelta, timezone


IST = timezone(timedelta(hours=5, minutes=30))


def parse_date(value):

    if not value:
        return None

    try:
        return date.fromisoformat(str(value).strip())
    except (ValueError, TypeError):
        return None


def resolve_ipo_status(row, today=None):

    today = today or datetime.now(IST).date()

    reported = str(
        row.get("status") or "unknown"
    ).strip().lower()

    opening = parse_date(row.get("open_date"))
    closing = parse_date(row.get("close_date"))
    allotment = parse_date(row.get("allotment_date"))
    listing = parse_date(row.get("listing_date"))

    dates = [
        value for value in
        [opening, closing, allotment, listing]
        if value is not None
    ]

    if dates != sorted(dates):
        return {
            "status": reported,
            "scheduled_status": "unknown",
            "status_source": "reported",
            "warning": "Conflicting IPO dates"
        }

    scheduled = "unknown"

    if listing and today >= listing:
        scheduled = "listing_due"

    elif allotment and today >= allotment:
        scheduled = "allotment_due"

    elif closing and today > closing:
        scheduled = "closed"

    elif opening and today < opening:
        scheduled = "upcoming"

    elif opening and closing and opening <= today <= closing:
        scheduled = "open"

    if reported not in ("", "unknown"):

        return {
            "status": reported,
            "scheduled_status": scheduled,
            "status_source": "reported",
            "warning": None
        }

    return {
        "status": scheduled,
        "scheduled_status": scheduled,
        "status_source": "schedule_inferred",
        "warning": None
    }
