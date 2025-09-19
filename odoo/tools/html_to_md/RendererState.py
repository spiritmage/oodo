# Part of Odoo. See LICENSE file for full copyright and licensing details.


class RendererState:
    def __init__(self):
        self._links = {}

    def reset(self):
        self._links = {}

    def add_link(self, link):
        self._links[link.key] = link

    def get_link(self, key):
        return self._links[key]

    @property
    def has_links(self):
        return bool(len(self._links))
