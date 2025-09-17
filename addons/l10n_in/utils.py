import re


def l10n_in_extract_digits(string):
    if not string:
        return string
    matches = re.findall(r"\d+", string)
    return "".join(matches)


def l10n_in_get_hsn_type(hsn_code):
    if not hsn_code:
        return hsn_code
    return 'service' if l10n_in_extract_digits(hsn_code).startswith('99') else 'consu'
