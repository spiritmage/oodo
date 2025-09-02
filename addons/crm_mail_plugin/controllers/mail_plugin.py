# Part of Odoo. See LICENSE file for full copyright and licensing details.

import logging
from werkzeug.exceptions import Forbidden

from odoo.http import request, route
from odoo.tools import html2plaintext
from odoo.tools.misc import formatLang

from odoo.addons.mail_plugin.controllers import mail_plugin

_logger = logging.getLogger(__name__)


class MailPluginController(mail_plugin.MailPluginController):
    def _get_record_redirect_url(self, model, record_id):
        if model == 'crm.lead':
            return f'/odoo/crm/{int(record_id)}'

        return super()._get_record_redirect_url(model, record_id)

    @route()
    def search_records(self, model, query, limit=30):
        if model == "crm.lead":
            if model not in self._mail_models_access_whitelist('read'):
                raise Forbidden()

            return self._search_leads([('name', 'ilike', query)], limit=limit)

        return super().search_records(model, query, limit)

    @staticmethod
    def _search_leads(domain, limit=30):
        """Search the leads base on the domain and format the result.

        The lead structure is:
        {
            id: the lead's id,
            name: the lead's name,
            expected_revenue: the expected revenue field value
            probability: the value of the probability field,
            recurring_revenue: the value of the recurring_revenue field if the lead has a recurring revenue
            recurring_plan: the value of the recurring plan field if the lead has a recurring revenue
        }
        """
        lead_count = request.env['crm.lead'].search_count(domain)
        partner_leads = request.env['crm.lead'].search(domain, limit=limit)
        recurring_revenues = request.env.user.has_group('crm.group_use_recurring_revenues')

        leads = []
        for lead in partner_leads:
            lead_values = {
                'id': lead.id,
                'name': lead.name,
                'expected_revenue': formatLang(request.env, lead.expected_revenue,
                                               currency_obj=lead.company_currency),
                'probability': lead.probability,
            }

            if recurring_revenues:
                lead_values.update({
                    'recurring_revenue': formatLang(request.env, lead.recurring_revenue,
                                                    currency_obj=lead.company_currency),
                    'recurring_plan': lead.recurring_plan.name,
                })

            leads.append(lead_values)

        return leads, lead_count

    def _get_contact_data(self, partner, **kwargs):
        """
        Return the leads key only if the current user can create leads. So, if they can not
        create leads, the section won't be visible on the addin side (like if the CRM
        module was not installed on the database).
        """
        contact_values = super()._get_contact_data(partner, **kwargs)

        if not request.env['crm.lead'].has_access('create'):
            return contact_values

        if not partner:
            contact_values['leads'] = []
        else:
            contact_values['leads'], contact_values['lead_count'] = self._search_leads(
                [('partner_id', '=', partner.id)])

        return contact_values

    def _mail_models_access_whitelist(self, access):
        models_whitelist = super()._mail_models_access_whitelist(access)
        if not request.env['crm.lead'].has_access(access):
            return models_whitelist
        return models_whitelist + ['crm.lead']

    def _translation_modules_whitelist(self):
        modules_whitelist = super()._translation_modules_whitelist()
        if not request.env['crm.lead'].has_access('create'):
            return modules_whitelist
        return modules_whitelist + ['crm_mail_plugin']

    @route('/mail_plugin/lead/create', type='jsonrpc', auth='outlook', cors="*")
    def crm_lead_create(self, partner_id, email_body, email_subject):
        partner = request.env['res.partner'].browse(partner_id).exists()
        if not partner:
            return {'error': 'partner_not_found'}

        record = request.env['crm.lead'].with_company(partner.company_id).create({
            'name': html2plaintext(email_subject),
            'partner_id': partner_id,
            'description': email_body,
        })

        return {'id': record.id}
