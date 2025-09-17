# Part of Odoo. See LICENSE file for full copyright and licensing details.

import logging
from werkzeug.exceptions import Forbidden

from odoo import _, Command
from odoo.http import request, route

from odoo.addons.mail_plugin.controllers import mail_plugin

_logger = logging.getLogger(__name__)


class MailPluginController(mail_plugin.MailPluginController):

    def _get_record_redirect_url(self, model, record_id):
        if model == 'project.task':
            return f'/odoo/all-tasks/{int(record_id)}'

        return super()._get_record_redirect_url(model, record_id)

    @route()
    def search_records(self, model, query, limit=30):
        if model == "project.project":
            if model not in self._mail_models_access_whitelist('read'):
                raise Forbidden()

            projects = request.env['project.project'].search([('name', 'ilike', query)], limit=limit)
            project_count = request.env['project.project'].search_count([('name', 'ilike', query)])

            return [
                {
                    'id': project.id,
                    'name': project.name,
                    'partner_name': ' - '.join(filter(bool, (
                        project.company_id.name,
                        project.partner_id.name,
                    ))),
                    'company_id': project.company_id.id,
                }
                for project in projects.sudo()
            ], project_count

        if model == "project.task":
            if model not in self._mail_models_access_whitelist('read'):
                raise Forbidden()

            return self._search_tasks([('name', 'ilike', query)], limit=limit)

        return super().search_records(model, query, limit)

    @staticmethod
    def _search_tasks(domain, limit=30):
        task_count = request.env['project.task'].search_count(domain)
        partner_tasks = request.env['project.task'].search(domain, limit=limit)
        accessible_projects = partner_tasks.project_id._filtered_access('read').ids
        return [
            {
                'id': task.id,
                'name': task.name,
                'project_name': task.project_id.name,
            } for task in partner_tasks if task.project_id.id in accessible_projects
        ], task_count

    def _get_contact_data(self, partner):
        """
        Overrides the base module's get_contact_data method by Adding the "tasks" key within the initial contact
        information dict loaded when opening an email on Outlook.
        This is structured this way to enable the "project" feature on the Outlook side only if the Odoo version
        supports it.

        Return the tasks key only if the current user can create tasks. So, if they can not
        create tasks, the section won't be visible on the addin side (like if the project
        module was not installed on the database).
        """
        contact_values = super()._get_contact_data(partner)

        if not request.env['project.task'].has_access('create'):
            return contact_values

        if not partner:
            contact_values['tasks'] = []
            contact_values['task_count'] = 0
        else:
            contact_values['tasks'], contact_values['task_count'] = self._search_tasks(
                [('partner_id', '=', partner.id)])
            contact_values['can_create_project'] = request.env['project.project'].has_access('create')

        return contact_values

    def _mail_models_access_whitelist(self, access):
        models_whitelist = super()._mail_models_access_whitelist(access)
        if request.env['project.project'].has_access(access):
            models_whitelist.append('project.project')
        if request.env['project.task'].has_access(access):
            models_whitelist.append('project.task')
        return models_whitelist

    def _translation_modules_whitelist(self):
        modules_whitelist = super()._translation_modules_whitelist()
        if not request.env['project.task'].has_access('create'):
            return modules_whitelist
        return modules_whitelist + ['project_mail_plugin']

    @route('/mail_plugin/task/create', type='jsonrpc', auth='outlook', cors="*")
    def task_create(self, email_subject, email_body, project_id, partner_id):
        partner = request.env['res.partner'].browse(partner_id).exists()
        if not partner:
            return {'error': 'partner_not_found'}

        if not request.env['project.project'].browse(project_id).exists():
            return {'error': 'project_not_found'}

        if not email_subject:
            email_subject = _('Task for %s', partner.name)

        record = request.env['project.task'].with_company(partner.company_id).create({
            'name': email_subject,
            'partner_id': partner_id,
            'description': email_body,
            'project_id': project_id,
            'user_ids': [Command.link(request.env.uid)],
        })

        return {'id': record.id, 'name': record.name}

    @route('/mail_plugin/project/create', type='jsonrpc', auth='outlook', cors="*")
    def project_create(self, name):
        record = request.env['project.project'].create({'name': name})
        return {"id": record.id, "name": record.name}
