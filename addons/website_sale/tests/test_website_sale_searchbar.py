from odoo.tests import HttpCase, tagged


@tagged('post_install', '-at_install')
class TestWebsiteSaleSearchbar(HttpCase):
    def test_searchbar(self):
        self.start_tour("/", 'test_searchbar_search_functionality', login="admin")
