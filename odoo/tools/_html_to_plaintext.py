from odoo.tools.html_to_md.html_to_md import get_converter


def _html_to_plaintext(root, markdown_newlines=False, **options):
    """
    :param markdown_newlines: Use double newlines and/or end lines with double space.
    """
    options = options or {}
    if markdown_newlines:
        options["line_ending"] = "  "
    return get_converter(root).render_markdown(options=options)


def style_to_dict(style):
    split_rules = [rule.split(":", 1) for rule in style.split(";") if ":" in rule]
    return {str.strip(name): str.strip(effect) for (name, effect) in split_rules}
