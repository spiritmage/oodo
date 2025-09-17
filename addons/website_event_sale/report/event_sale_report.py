# -*- coding: utf-8 -*-
# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import fields, models


class EventSaleReport(models.Model):
    _inherit = 'event.sale.report'

    is_published = fields.Boolean('Published Events', readonly=True)

    def _query(self, with_=None, select=None, join=None, group_by=None, where=None):
        return super()._query(select=['event_event.is_published as is_published'] + (select or []))
