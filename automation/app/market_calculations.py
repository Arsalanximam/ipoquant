def estimated_listing_price(
    price,
    gmp,
):
    if price is None:
        return None

    if gmp is None:
        return price

    return round(
        float(price) + float(gmp),
        2,
    )

def estimated_listing_premium(
    price,
    gmp,
):
    if (
        price is None
        or price == 0
        or gmp is None
    ):
        return None

    return round(
        (
            float(gmp)
            / float(price)
        ) * 100,
        2,
    )

def lot_investment(
    price,
    lot_size,
):
    if price is None or not lot_size:
        return None

    try:

        number = int(
            str(lot_size)
            .replace(",", "")
            .strip()
        )

        return round(
            float(price) * number,
            2,
        )

    except (
        ValueError,
        TypeError,
    ):
        return None


from datetime import datetime, date
from zoneinfo import ZoneInfo

def now_india():
    return datetime.now(ZoneInfo("Asia/Kolkata"))

def today_india():
    return now_india().date()

def parse_ipo_date(value):
    if not value:
        return None

    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    text = str(value).strip()

    formats = [
        "%d-%b-%Y",
        "%d-%B-%Y",
        "%d/%m/%Y",
        "%d-%m-%Y",
        "%Y-%m-%d",
        "%d-%b",
        "%d-%B",
    ]

    for fmt in formats:
        try:
            parsed = datetime.strptime(text, fmt).date()

            if "%Y" not in fmt:
                parsed = parsed.replace(
                    year=today_india().year
                )

            return parsed

        except ValueError:
            continue

    return None

def is_closing_soon(
    open_date,
    close_date,
    listing_date=None,
    window_days=1,
):
    today = today_india()

    opening = parse_ipo_date(open_date)
    closing = parse_ipo_date(close_date)
    listing = parse_ipo_date(listing_date)

    if listing and today >= listing:
        return False

    if not opening or not closing:
        return False

    if not (opening <= today <= closing):
        return False

    return 0 <= (closing - today).days <= window_days
