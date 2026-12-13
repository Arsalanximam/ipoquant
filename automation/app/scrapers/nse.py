"""Robust NSE IPO subscription scraper.

Primary source: official NSE IPO pages.
The old implementation depended on the undocumented ``/api/ipo-active-category``
JSON endpoint. When NSE returns an HTML challenge/error page, ``resp.json()``
raises and subscription data disappears from IPO Verdict.

This version keeps the fast JSON path, then uses a cached public subscription
table as fallback. Failed NSE JSON requests are temporarily suppressed so the
scheduler does not hammer NSE repeatedly for every IPO.
"""

from __future__ import annotations

import logging
import re
import threading
from datetime import datetime, timezone
import time
from typing import Any, Dict, Optional, List

import requests
from rapidfuzz import fuzz

logger = logging.getLogger(__name__)

BASE_URL = "https://www.nseindia.com"
IPO_LIST_URL = f"{BASE_URL}/market-data/all-upcoming-issues-ipo"
IPO_SUBSCRIPTION_ENDPOINT = f"{BASE_URL}/api/ipo-active-category"

# Public fallback.
IPOWATCH_SUBSCRIPTION_URL = (
    "https://ipowatch.in/ipo-subscription-status-today/"
)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/140.0.0.0 Safari/537.36"
    ),
    "Accept": (
        "application/json, text/plain, */*"
    ),
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": IPO_LIST_URL,
    "Connection": "keep-alive",
}

_CACHE_LOCK = threading.Lock()

# Main subscription cache.
_CACHE: Dict[str, Dict[str, Any]] = {}
_CACHE_LOADED_AT = 0.0
_CACHE_TTL_SECONDS = 180.0

# External fallback cache.
_EXTERNAL_CACHE: List[Dict[str, Any]] = []
_EXTERNAL_CACHE_LOADED_AT = 0.0
_EXTERNAL_CACHE_TTL_SECONDS = 180.0

# When NSE returns HTML / blocks the JSON endpoint, don't retry it for every
# IPO. This was the main reason for the repeated log spam.
_JSON_FAILED_UNTIL = 0.0
_JSON_FAILURE_COOLDOWN_SECONDS = 180.0


# =========================================================
# BASIC HELPERS
# =========================================================

def _to_float(value: Any) -> Optional[float]:
    if value is None:
        return None

    text = str(value).strip().lower()

    if not text or text in {
        "-",
        "—",
        "na",
        "n/a",
        "null",
        "none",
    }:
        return None

    text = (
        text
        .replace(",", "")
        .replace("x", "")
        .strip()
    )

    match = re.search(
        r"-?\d+(?:\.\d+)?",
        text,
    )

    if not match:
        return None

    try:
        return float(match.group(0))
    except ValueError:
        return None


def _normalize_name(value: str) -> str:
    text = str(value or "").lower()

    text = re.sub(
        r"\b(limited|ltd|india|private|pvt)\b",
        " ",
        text,
    )

    text = re.sub(
        r"[^a-z0-9]+",
        " ",
        text,
    )

    return re.sub(
        r"\s+",
        " ",
        text,
    ).strip()


def _match_score(
    target: str,
    candidate: str,
) -> int:

    a = _normalize_name(target)
    b = _normalize_name(candidate)

    if not a or not b:
        return 0

    if a == b:
        return 100

    if a in b or b in a:
        return 96

    return int(
        max(
            fuzz.token_set_ratio(a, b),
            fuzz.partial_ratio(a, b),
        )
    )


def _extract_row_value(
    row: Dict[str, Any],
    *names: str,
) -> Any:

    lowered = {
        str(k).strip().lower(): v
        for k, v in row.items()
    }

    for name in names:
        if name.lower() in lowered:
            return lowered[name.lower()]

    for key, value in lowered.items():
        if any(
            name.lower() in key
            for name in names
        ):
            return value

    return None


# =========================================================
# JSON PARSING
# =========================================================

def _parse_json_rows(
    payload: Any,
) -> List[Dict[str, Any]]:

    if isinstance(payload, list):
        return [
            x
            for x in payload
            if isinstance(x, dict)
        ]

    if not isinstance(payload, dict):
        return []

    for key in (
        "data",
        "rows",
        "result",
        "results",
        "records",
    ):
        value = payload.get(key)

        if isinstance(value, list):
            return [
                x
                for x in value
                if isinstance(x, dict)
            ]

        if isinstance(value, dict):
            nested = _parse_json_rows(value)

            if nested:
                return nested

    return []


def _parse_json_subscription(target, rows):

    import math

    identity = company_identity(target)

    if not identity:
        return None

    matches = []

    for row in rows:

        if not isinstance(row, dict):
            continue

        candidate = (
            row.get("companyName")
            or row.get("company")
            or row.get("company_name")
            or row.get("name")
            or row.get("symbol")
            or ""
        )

        if company_identity(str(candidate)) == identity:
            matches.append(row)

    if len(matches) != 1:
        return None

    row = matches[0]

    def value(*keys):

        raw = _extract_row_value(row, *keys)

        if isinstance(raw, bool):
            return None

        try:
            number = _to_float(raw)

            if number is None:
                return None

            number = float(number)

            if not math.isfinite(number) or number < 0:
                return None

            return number

        except (TypeError, ValueError, OverflowError):
            return None

    result = {
        "qib": value("qib", "QIB"),
        "nii": value("nii", "NII", "hni"),
        "retail": value("retail", "RII"),
        "overall": value(
            "subscription",
            "overallSubscription",
            "overall",
            "totalSubscription",
            "total"
        )
    }

    if result["overall"] is None:

        offered = value(
            "offered", "reserved", "sharesOffered"
        )

        bids = value(
            "bids", "sharesBid", "bidQuantity"
        )

        if offered is not None and offered > 0 and bids is not None:

            ratio = bids / offered

            if math.isfinite(ratio):
                result["overall"] = round(ratio, 2)

    if all(v is None for v in result.values()):
        return None

    return result


# =========================================================
# NSE JSON
# =========================================================

def _warmed_session() -> requests.Session:

    session = requests.Session()
    session.headers.update(HEADERS)

    session.get(
        BASE_URL,
        timeout=12,
    )

    session.get(
        IPO_LIST_URL,
        timeout=12,
    )

    return session


def _try_json_endpoint(
    company_name: str,
) -> Optional[Dict[str, Any]]:

    global _JSON_FAILED_UNTIL

    now = time.time()

    # NSE already failed recently.
    if now < _JSON_FAILED_UNTIL:
        return None

    try:

        session = _warmed_session()

        response = session.get(
            IPO_SUBSCRIPTION_ENDPOINT,
            timeout=12,
        )

        response.raise_for_status()

        content_type = (
            response.headers.get(
                "content-type",
                "",
            )
        )

        # IMPORTANT:
        # NSE frequently returns an HTML anti-bot/challenge page.
        # Put this into cooldown immediately.
        if "json" not in content_type.lower():

            _JSON_FAILED_UNTIL = (
                time.time()
                + _JSON_FAILURE_COOLDOWN_SECONDS
            )

            logger.warning(
                "NSE subscription endpoint returned non-JSON content; "
                "pausing NSE JSON requests for %d seconds",
                _JSON_FAILURE_COOLDOWN_SECONDS,
            )

            return None

        payload = response.json()

        parsed = _parse_json_subscription(
            company_name,
            _parse_json_rows(payload),
        )

        if parsed is not None:
            parsed["retrieved_at"] = datetime.now(timezone.utc).isoformat()

        return parsed

    except Exception as exc:

        _JSON_FAILED_UNTIL = (
            time.time()
            + _JSON_FAILURE_COOLDOWN_SECONDS
        )

        logger.info(
            "NSE JSON subscription path unavailable; "
            "pausing retries for %d seconds: %s",
            _JSON_FAILURE_COOLDOWN_SECONDS,
            exc,
        )

        return None


# =========================================================
# HTML HELPERS
# =========================================================

def _parse_html_tables(
    html: str,
) -> List[Dict[str, Any]]:

    try:
        from bs4 import BeautifulSoup
    except ImportError:
        return []

    soup = BeautifulSoup(
        html or "",
        "html.parser",
    )

    rows: List[Dict[str, Any]] = []

    for table in soup.find_all("table"):

        headers = [
            x.get_text(
                " ",
                strip=True,
            )
            for x in table.find_all("th")
        ]

        header_text = " ".join(
            headers
        ).lower()

        if headers and not any(
            key in header_text
            for key in (
                "company",
                "subscription",
                "ipo",
                "issue",
            )
        ):
            continue

        body_rows = table.find_all("tr")

        for tr in body_rows:

            cells = [
                x.get_text(
                    " ",
                    strip=True,
                )
                for x in tr.find_all(
                    ["th", "td"]
                )
            ]

            if len(cells) < 2:
                continue

            links = [
                a.get("href") or ""
                for a in tr.find_all("a")
            ]

            rows.append(
                {
                    "cells": cells,
                    "links": links,
                    "headers": headers,
                }
            )

    return rows


def _html_table_cell_rows(
    html: str,
) -> List[List[str]]:

    try:
        from bs4 import BeautifulSoup

        soup = BeautifulSoup(
            html or "",
            "html.parser",
        )

        return [
            [
                x.get_text(
                    " ",
                    strip=True,
                )
                for x in tr.find_all(
                    ["th", "td"]
                )
            ]
            for tr in soup.find_all("tr")
            if len(
                tr.find_all(
                    ["th", "td"]
                )
            ) >= 2
        ]

    except Exception:
        return []


# =========================================================
# TABLE SUBSCRIPTION PARSER
# =========================================================



# =========================================================
# EXTERNAL FALLBACK
# =========================================================





# =========================================================
# PUBLIC FUNCTION
# =========================================================


# SUBSCRIPTION_PROVIDER_V6

from app.subscription_parser import (
    parse_subscription_value,
    parse_subscription_row,
    subscription_coverage
)

from app.company_identity import company_identity


def _find_subscription_from_cells(cells, headers=None):

    if not headers:
        return None

    parsed = parse_subscription_row(
        headers, cells
    )

    return parsed.get("overall")


def _external_subscription(company_name):

    rows = _external_subscription_table()

    identity = company_identity(company_name)

    if not identity:
        return None

    matches = [
        row for row in rows
        if company_identity(
            row.get("company", "")
        ) == identity
    ]

    if len(matches) != 1:
        return None

    return matches[0]


def reconcile_subscription_sources(primary, secondary):

    primary = primary or {}
    secondary = secondary or {}

    result = {}
    provenance = {}
    conflicts = []

    categories = (
        "overall", "qib", "nii", "retail",
        "snii", "bnii", "employee", "shareholder"
    )

    for category in categories:

        first = parse_subscription_value(
            primary.get(category)
        )

        second = parse_subscription_value(
            secondary.get(category)
        )

        if first is not None:

            result[category] = first

            provenance[category] = {
                "source": primary.get("source"),
                "retrieved_at": primary.get(
                    "retrieved_at"
                )
            }

        elif second is not None:

            result[category] = second

            provenance[category] = {
                "source": secondary.get("source"),
                "retrieved_at": secondary.get(
                    "retrieved_at"
                )
            }

        else:

            result[category] = None

        if first is not None and second is not None:

            denominator = max(
                abs(first), abs(second)
            )

            difference = (
                abs(first - second) / denominator
                if denominator else 0
            )

            if difference > 0.10:

                conflicts.append({
                    "category": category,
                    "primary_value": first,
                    "secondary_value": second,
                    "difference_pct": round(
                        difference * 100, 2
                    )
                })

    sources = sorted({
        item["source"]
        for item in provenance.values()
        if item.get("source")
    })

    result["source"] = (
        " + ".join(sources)
        if sources else None
    )

    timestamps = {
        item.get("retrieved_at")
        for item in provenance.values()
    }

    result["retrieved_at"] = (
        next(iter(timestamps))
        if len(timestamps) == 1
        else None
    )

    result["field_sources"] = provenance
    result["source_conflicts"] = conflicts

    result["coverage"] = subscription_coverage(
        result
    )

    result["independently_verified"] = False

    return result


def fetch_subscription(company_name):

    # V566 PROVIDER RESILIENCE

    import math

    company_name = str(company_name or "").strip()

    if not company_name:
        return None

    categories = (
        "overall", "qib", "nii", "retail",
        "snii", "bnii", "employee", "shareholder"
    )

    def sanitize(data):

        if not isinstance(data, dict):
            return {}

        result = dict(data)

        for key in categories:

            raw = result.get(key)

            try:

                if isinstance(raw, bool):
                    result[key] = None
                    continue

                number = parse_subscription_value(raw)

                if (
                    number is None
                    or not math.isfinite(float(number))
                    or float(number) < 0
                ):
                    result[key] = None
                else:
                    result[key] = float(number)

            except (TypeError, ValueError, OverflowError):
                result[key] = None

        return result

    primary = {}
    secondary = {}

    try:
        primary = sanitize(
            _try_json_endpoint(company_name)
        )

        if primary:
            primary["source"] = "NSE"

    except Exception as exc:
        logger.warning(
            "NSE subscription unavailable: %s: %s",
            company_name,
            type(exc).__name__
        )

    required = ("overall", "qib", "nii", "retail")

    if any(primary.get(key) is None for key in required):

        try:
            secondary = sanitize(
                _external_subscription(company_name)
            )

        except Exception as exc:
            logger.warning(
                "External subscription unavailable: %s: %s",
                company_name,
                type(exc).__name__
            )

    result = reconcile_subscription_sources(
        primary, secondary
    )

    if not result["coverage"]["available_categories"]:
        return None

    return result


# SUBSCRIPTION_TABLE_PARSER_V6

from app.subscription_parser import identify_category


def parse_external_subscription_html(html):

    from bs4 import BeautifulSoup

    soup = BeautifulSoup(html, "html.parser")

    results = []

    for table in soup.find_all("table"):

        rows = table.find_all("tr")

        header_index = None
        headers = []
        company_index = None

        for index, tr in enumerate(rows[:5]):

            cells = tr.find_all(["th", "td"])

            if any(
                cell.get("colspan", "1") != "1"
                or cell.get("rowspan", "1") != "1"
                for cell in cells
            ):
                continue

            labels = [
                cell.get_text(" ", strip=True)
                for cell in cells
            ]

            categories = {
                identify_category(label)
                for label in labels
            }

            names = [
                i for i, label in enumerate(labels)
                if label.strip().lower() in (
                    "ipo", "ipo name", "company",
                    "company name", "name"
                )
            ]

            if (
                len(names) == 1
                and len(categories - {None}) >= 2
            ):

                header_index = index
                headers = labels
                company_index = names[0]

                break

        if header_index is None:
            continue

        for tr in rows[header_index + 1:]:

            elements = tr.find_all(["td", "th"])

            if any(
                cell.get("colspan", "1") != "1"
                or cell.get("rowspan", "1") != "1"
                for cell in elements
            ):
                continue

            cells = [
                cell.get_text(" ", strip=True)
                for cell in elements
            ]

            if len(cells) != len(headers):
                continue

            company = cells[company_index].strip()

            if not company:
                continue

            parsed = parse_subscription_row(
                headers, cells
            )

            if not parsed:
                continue

            parsed["company"] = company

            parsed["source"] = "IPOWatch"

            parsed["retrieved_at"] = datetime.now(
                timezone.utc
            ).isoformat()

            results.append(parsed)

    return results


def _external_subscription_table(force_refresh=False):

    global _EXTERNAL_CACHE
    global _EXTERNAL_CACHE_LOADED_AT

    now = time.time()

    with _CACHE_LOCK:
        if (
            not force_refresh
            and _EXTERNAL_CACHE_LOADED_AT > 0
            and now - _EXTERNAL_CACHE_LOADED_AT
                < _EXTERNAL_CACHE_TTL_SECONDS
        ):
            return list(_EXTERNAL_CACHE)

    urls = [
        IPOWATCH_SUBSCRIPTION_URL,
        "https://ipowatch.in/ipo-subscription/"
    ]

    results = []

    for url in dict.fromkeys(urls):

        try:

            response = requests.get(
                url,
                headers={
                    "User-Agent": HEADERS["User-Agent"]
                },
                timeout=12,
                allow_redirects=False
            )

            if 300 <= response.status_code < 400:
                continue

            response.raise_for_status()

            parsed = parse_external_subscription_html(
                response.text
            )

            for row in parsed:
                row["source_url"] = url

            if parsed:
                results = parsed
                break

        except Exception as exc:
            logger.warning(
                "Subscription provider failed: %s: %s",
                url, type(exc).__name__
            )

    with _CACHE_LOCK:
        _EXTERNAL_CACHE = list(results)
        _EXTERNAL_CACHE_LOADED_AT = time.time()

    return results
