
import re
import math


def parse_subscription_value(value):

    if value is None or isinstance(value, bool):
        return None

    text = str(value).strip().lower()
    text = text.replace(",", "")

    if not re.fullmatch(
        r"\d+(?:\.\d+)?\s*[x?]?", text
    ):
        return None

    number = float(
        text.rstrip("x?").strip()
    )

    if not math.isfinite(number):
        return None

    return number


def identify_category(header):

    text = str(header).lower().strip()

    text = re.sub(
        r"\b(?:subscription|times)\b", "", text
    )

    text = re.sub(r"[^a-z0-9]+", " ", text)
    text = " ".join(text.split())

    aliases = {
        "qib": "qib",
        "qualified institutional buyers": "qib",
        "nii": "nii",
        "hni": "nii",
        "non institutional investors": "nii",
        "snii": "snii",
        "shni": "snii",
        "small nii": "snii",
        "small hni": "snii",
        "bnii": "bnii",
        "bhni": "bnii",
        "big nii": "bnii",
        "big hni": "bnii",
        "retail": "retail",
        "rii": "retail",
        "retail investors": "retail",
        "retail individual investors": "retail",
        "total": "overall",
        "overall": "overall",
        "employee": "employee",
        "employees": "employee",
        "shareholder": "shareholder",
        "shareholders": "shareholder"
    }


    additional_aliases = {
        "qib x": "qib",
        "nii x": "nii",
        "hni x": "nii",
        "rii x": "retail",
        "retail x": "retail",
        "total x": "overall",
        "overall x": "overall",
        "qibs": "qib",
        "non institutional buyers": "nii",
        "retail individual bidders": "retail",
        "total subscribed": "overall"
    }

    return aliases.get(text) or additional_aliases.get(text)



def parse_subscription_row(headers, cells):

    if len(headers) != len(cells):
        return {}

    result = {}
    conflicts = set()

    for header, cell in zip(headers, cells):

        category = identify_category(header)

        if category is None:
            continue

        value = parse_subscription_value(cell)

        if value is None:
            continue

        if category in result:

            if result[category] != value:
                conflicts.add(category)

        else:

            result[category] = value

    for category in conflicts:

        result.pop(category, None)

    return result


def subscription_coverage(data):

    categories = (
        "overall", "qib", "nii", "retail"
    )

    available = [
        key for key in categories
        if parse_subscription_value(
            data.get(key)
        ) is not None
    ]

    return {
        "available_categories": available,
        "missing_categories": [
            key for key in categories
            if key not in available
        ],
        "coverage_pct": round(
            len(available) / len(categories) * 100,
            2
        )
    }
