# -*- coding:utf-8 -*-
# Part of Odoo. See LICENSE file for full copyright and licensing details.
from collections import defaultdict
from datetime import datetime

from odoo import fields, models
from odoo.osv.expression import AND


class ResourceCalendar(models.Model):
    _inherit = 'resource.calendar'

    contracts_count = fields.Integer("# Contracts using it", compute='_compute_contracts_count', groups="hr_contract.group_hr_contract_manager")

    def transfer_leaves_to(self, other_calendar, resources=None, from_date=None):
        """
            Transfer some resource.calendar.leaves from 'self' to another calendar 'other_calendar'.
            Transfered leaves linked to `resources` (or all if `resources` is None) and starting
            after 'from_date' (or today if None).
        """
        from_date = from_date or fields.Datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        domain = [
            ('calendar_id', 'in', self.ids),
            ('date_from', '>=', from_date),
        ]
        domain = AND([domain, [('resource_id', 'in', resources.ids)]]) if resources else domain

        self.env['resource.calendar.leaves'].search(domain).write({
            'calendar_id': other_calendar.id,
        })

    def _compute_contracts_count(self):
        count_data = self.env['hr.contract']._read_group(
            [('resource_calendar_id', 'in', self.ids), ('employee_id', '!=', False)],
            ['resource_calendar_id'],
            ['__count'])
        mapped_counts = {resource_calendar.id: count for resource_calendar, count in count_data}
        for calendar in self:
            calendar.contracts_count = mapped_counts.get(calendar.id, 0)

    def action_open_contracts(self):
        self.ensure_one()
        action = self.env["ir.actions.actions"]._for_xml_id("hr_contract.action_hr_contract")
        action.update({'domain': [('resource_calendar_id', '=', self.id), ('employee_id', '!=', False)]})
        return action

    def _is_fully_flexible_at(self, date_start, date_end):
        fully_flexible_resources = defaultdict(lambda: self.env['resource.resource'])
        resource_employees = self.env['hr.employee'].search([('resource_id', 'in', self.ids)])
        valid_contracts = self.env['hr.contract'].sudo().search([
            ('employee_id', 'in', resource_employees.ids),
            '|',
            ('date_start', '<=', date_start.date()),
            ('date_start', '=', False),
            '|',
            ('date_end', '>=', date_end.date()),
            ('date_end', '=', False),
        ])
        for resource in self:
            resource_employee = resource_employees.filtered(lambda e: e.resource_id.id == resource.id)
            resource_contracts = valid_contracts.filtered(lambda v: v in resource_employee.sudo().contract_ids).sorted('date_version')
            if not resource_contracts:
                fully_flexible_resources[resource] = False
                continue
            contract = resource_contracts[len(resource_contracts) - 1]
            fully_flexible_resources[resource] = not contract.resource_calendar_id
        return fully_flexible_resources
