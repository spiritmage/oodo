# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import api, fields, models
from odoo.exceptions import ValidationError


class HrEmployeeDeparture(models.Model):
    _name = "hr.employee.departure"
    _description = "Employee Departure"

    def _get_default_departure_date(self):
        employee = self.env['hr.employee'].browse(self.env.context.get('active_id', False))
        departure_date = employee._get_departure_date() if employee else False
        return departure_date or fields.Date.today()

    def _get_default_employee_id(self):
        active_id = self.env.context.get('active_id', [])
        if active_id:
            return self.env['hr.employee'].browse(active_id)
        return self.env['hr.employee']

    def _get_domain_employee_id(self):
        return [('active', '=', True), ('company_id', 'in', self.env.companies.ids)]

    employee_id = fields.Many2one(
        'hr.employee', string='Employee', required=True,
        default=_get_default_employee_id,
        domain=lambda self: self._get_domain_employee_id(),
    )
    state = fields.Selection([
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('done', 'Done'),
        ('cancelled', 'Cancelled')], default="draft", required=True)
    country_code = fields.Char(compute="_compute_country_code")
    departure_reason_id = fields.Many2one(
        "hr.departure.reason",
        string="End Reason",
        default=lambda self: self.env['hr.departure.reason'].search([], limit=1),
        required=True, ondelete='restrict')
    departure_description = fields.Html(string="Additional Information")
    departure_date = fields.Date(
        string="Departure Date",
        default=_get_default_departure_date,
        required=True)
    action_at = fields.Selection([
        ('departure_date', 'Departure Date'),
        ('other', 'Other Date'),
    ], default='departure_date', required=True)
    action_other_date = fields.Date()
    do_archive_employee = fields.Boolean(default=True, string="Archive Employee")
    do_set_date_end = fields.Boolean(
        string="Set Contract End Date",
        default=lambda self: self.env.user.has_group('hr_contract.group_hr_contract_manager'),
        help="Limit contracts date to End of Contract and cancel future ones.")
    has_selected_actions = fields.Boolean(compute='_compute_has_selected_actions')
    apply_immediately = fields.Boolean(compute="_compute_apply_immediately")
    apply_date = fields.Date(compute='_compute_apply_date', store=True)

    def _get_action_fields(self):
        return [f for f in self._fields if f.startswith('do_')]

    @api.depends('employee_id')
    def _compute_country_code(self):
        for departure in self:
            departure.country_code = departure.employee_id.company_id.country_id.code

    @api.depends(lambda self: self._get_action_fields())
    def _compute_has_selected_actions(self):
        action_fields = self._get_action_fields()
        for departure in self:
            departure.has_selected_actions = any(departure[field] for field in action_fields)

    @api.depends('action_at', 'departure_date', 'action_other_date')
    def _compute_apply_immediately(self):
        today = fields.Date.today()
        for departure in self:
            if departure.state in ['done', 'cancel']:
                departure.apply_immediately = False
            elif departure.action_at == "departure_date":
                departure.apply_immediately = departure.departure_date <= today
            elif departure.action_at == "other":
                departure.apply_immediately = not departure.action_other_date or departure.action_other_date <= today
            else:
                departure.apply_immediately = False

    @api.depends('action_at', 'departure_date', 'action_other_date')
    def _compute_apply_date(self):
        today = fields.Date.today()
        for departure in self:
            if departure.action_at == 'departure_date':
                departure.apply_date = max(departure.departure_date, today)
            else:
                departure.apply_date = departure.action_other_date or today

    def _check_departure_validity(self):
        for departure in self:
            active_version = departure.employee_id.current_version_id
            if active_version.contract_date_start and active_version.contract_date_start > departure.departure_date:
                raise ValidationError(self.env._("Departure date can't be earlier than the start date of current contract."))

    def create(self, vals_list):
        res = super().create(vals_list)
        for departure in res:
            departure.employee_id._get_version(departure.departure_date).write({
                'departure_id': departure.id,
            })
        return res

    def action_register(self):
        self._check_departure_validity()
        for departure in self:
            employee = departure.employee_id
            active_version = employee.version_id

            if departure.apply_date > fields.Date.today():
                raise ValidationError(self.env._("The apply date isn't reached yet."))

            if departure.do_archive_employee and departure.employee_id.active:
                employee.action_archive()

            if departure.do_set_date_end and active_version.contract_date_start:
                active_version.write({'contract_date_end': departure.departure_date})

        self.state = 'done'

    def action_schedule(self):
        self.state = 'scheduled'

    def action_cancel(self):
        self.state = 'cancelled'
        self.employee_id.version_id.departure_id = False

    def action_draft(self):
        self.state = 'draft'

    def _cron_apply_departure(self):
        departures = self.search([
            ('state', '=', 'scheduled'),
            ('apply_date', '<=', fields.Date.today()),
        ])
        for departure in departures:
            departure.action_register()
