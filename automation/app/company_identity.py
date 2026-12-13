
import re


def clean_company_name(raw):
    name = str(raw or "").strip()
    name = re.sub(r"\s+", " ", name)

    # Remove corrupted listing information.
    name = re.sub(
        r"\s*\[email protected\].*$",
        "",
        name,
        flags=re.IGNORECASE
    )

    # Remove status codes attached to IPO or SME labels.
    name = re.sub(
        r"\s+(IPO|SME)\s*[OUCAL]$",
        r" \1",
        name,
        flags=re.IGNORECASE
    )

    # Remove market labels from the display name.
    name = re.sub(
        r"\s+(?:(?:NSE|BSE)\s+)?(?:SME|IPO)$",
        "",
        name,
        flags=re.IGNORECASE
    )

    return name.strip()


def company_identity(raw):
    name = clean_company_name(raw).casefold()
    name = re.sub(r"[^\w\s]", " ", name)
    return re.sub(r"\s+", " ", name).strip()


from datetime import datetime


def normalize_ipo_date(value, reference_year=None):
    if value is None:
        return None

    value = str(value).strip()

    for fmt in (
        "%Y-%m-%d",
        "%d-%b-%Y",
        "%d %b %Y",
        "%d/%m/%Y"
    ):
        try:
            return datetime.strptime(value, fmt).date().isoformat()
        except ValueError:
            pass

    if reference_year is not None:
        for fmt in ("%d-%b-%Y", "%d %b %Y"):
            try:
                return datetime.strptime(
                    f"{value}{fmt[2]}{reference_year}",
                    fmt
                ).date().isoformat()
            except ValueError:
                pass

    return None


def resolve_company_aliases(db, company):
    from app.models import IPOSnapshot

    identity = company_identity(company)
    exact_key = str(company or "").strip().lower()

    if not identity:
        return []

    rows = [
        row for row in db.query(IPOSnapshot).all()
        if company_identity(row.company) == identity
    ]

    if not rows:
        return [exact_key]

    keys = {row.normalized_name for row in rows}

    if len(keys) == 1:
        return sorted(keys)

    matched = 0
    conflicting = False

    for field in ("open_date", "close_date", "listing_date"):
        raw = [
            (row.normalized_name, getattr(row, field))
            for row in rows
            if getattr(row, field)
        ]

        explicit = {
            normalize_ipo_date(value)
            for _, value in raw
        } - {None}

        years = {int(date[:4]) for date in explicit}

        year = next(iter(years)) if len(years) == 1 else None

        parsed = [
            (key, normalize_ipo_date(value, year))
            for key, value in raw
        ]

        dates = {date for _, date in parsed if date}

        if len(dates) > 1:
            conflicting = True

        elif (
            len(dates) == 1
            and all(date is not None for _, date in parsed)
            and {key for key, date in parsed if date} == keys
        ):
            matched += 1

    if not conflicting and matched >= 2:
        return sorted(keys)

    return [exact_key]
