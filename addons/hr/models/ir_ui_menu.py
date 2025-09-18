# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import models


class IrUiMenu(models.Model):
    _inherit = 'ir.ui.menu'

    def _load_menus_blacklist(self):
        res = super()._load_menus_blacklist()
<<<<<<< ce2d134d3e8e5c0d96529c1d0490f1e0c5e28294
        if self.env.user.has_group('hr.group_hr_user'):
            res.append(self.env.ref('hr.menu_hr_employee').id)
        else:
            is_department_manager = bool(self.env["hr.department"].search_count([
                ('manager_id', 'in', self.env.user.employee_ids.ids)
            ]))
            if not is_department_manager:
                res.append(self.env.ref('hr.menu_hr_department_kanban').id)
||||||| 1469b8fb5ffe33d3bbb45ad5f360a943484c5c42
        if self.env.user.has_group('hr.group_hr_user'):
            res.append(self.env.ref('hr.menu_hr_employee').id)
=======
        emp_menu = self.env.ref('hr.menu_hr_employee', raise_if_not_found=False)
        if emp_menu and self.env.user.has_group('hr.group_hr_user'):
            res.append(emp_menu.id)
>>>>>>> 7c5efd7a9ab9bceb79ec073dccee11157a4e1601
        return res
