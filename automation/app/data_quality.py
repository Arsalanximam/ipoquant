import math

def valid_number(value, allow_negative=False):
    """Reject missing, invalid and non-finite numbers."""
    if value is None or isinstance(value, bool):
        return None

    try:
        number = float(value)
    except (ValueError, TypeError, OverflowError):
        return None

    if not math.isfinite(number):
        return None

    if not allow_negative and number < 0:
        return None

    return number
