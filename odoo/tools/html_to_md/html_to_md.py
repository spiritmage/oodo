# Part of Odoo. See LICENSE file for full copyright and licensing details.

import logging
from typing import Union

import lxml

_logger = logging.getLogger(__name__)

from .NodeWithChildren import (
    ANode,
    BlockNode,
    BlockquoteNode,
    BoldNode,
    BrNode,
    EmphasisNode,
    H1Node, H2Node, H3Node, H4Node, H5Node, H6Node,
    HrNode,
    ImgNode,
    InlineNode,
    LiNode,
    NodeWithChildren,
    OlNode,
    PNode,
    StrikeNode,
    TdNode,
    TrNode,
    UlNode,
)
from .Renderer import MarkdownRenderer
from .TextNode import TextNode

TAG_TO_NODE_CLASS = {
    "a": ANode,
    "b": BoldNode,
    "blockquote": BlockquoteNode,
    "br": BrNode,
    "del": StrikeNode,
    "div": BlockNode,
    "em": EmphasisNode,
    "h1": H1Node,
    "h2": H2Node,
    "h3": H3Node,
    "h4": H4Node,
    "h5": H5Node,
    "h6": H6Node,
    "hr": HrNode,
    "i": EmphasisNode,
    "img": ImgNode,
    "li": LiNode,
    "ol": OlNode,
    "p": PNode,
    "span": InlineNode,
    "strike": StrikeNode,
    "strong": BoldNode,
    "table": NodeWithChildren,
    "td": TdNode,
    "th": TdNode,
    "tr": TrNode,
    "u": EmphasisNode,
    "ul": UlNode,
}


# noinspection PyProtectedMember
def get_converter(root_node: lxml.etree._Element) -> MarkdownRenderer:
    return MarkdownRenderer(root_node, get_node)


def get_node(tag: str, options, **kwargs) -> Union[NodeWithChildren, TextNode]:
    node_class = TAG_TO_NODE_CLASS.get(tag)
    if not node_class:
        _logger.debug("html_to_md: no match found for tag %s, using base NodeWithChildren", tag)
        node_class = NodeWithChildren
    elif tag == "img" and not options.get("keep_images"):
        node_class = NodeWithChildren
    return node_class(get_node, options, **kwargs)


def convert_html_string(html: str, options=None) -> str:
    """Convenience method to convert an HTML string to Markdown.

    Parses the HTML string, selects the <body> if present, and renders Markdown.
    """
    tree = lxml.etree.fromstring(html, parser=lxml.etree.HTMLParser())
    body_nodes = tree.xpath("//body")
    root = body_nodes[0] if body_nodes else tree
    return get_converter(root).render_markdown(options=options)
