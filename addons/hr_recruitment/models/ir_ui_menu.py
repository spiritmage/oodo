# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import models


class IrUiMenu(models.Model):
    _inherit = 'ir.ui.menu'

    def _load_menus_blacklist(self):
        res = super()._load_menus_blacklist()
<<<<<<< ce2d134d3e8e5c0d96529c1d0490f1e0c5e28294
        is_interviewer = self.env.user.has_group('hr_recruitment.group_hr_recruitment_interviewer')
        is_user = self.env.user.has_group('hr_recruitment.group_hr_recruitment_user')
        if not is_interviewer:
            res.append(self.env.ref('hr.menu_view_hr_job').id)
        elif is_interviewer and not is_user:
            res.append(self.env.ref('hr_recruitment.menu_hr_job_position').id)
        else:
            res.append(self.env.ref('hr_recruitment.menu_hr_job_position_interviewer').id)
||||||| 1469b8fb5ffe33d3bbb45ad5f360a943484c5c42
        if self.env.user.has_group('hr_recruitment.group_hr_recruitment_interviewer') and not self.env.user.has_group('hr_recruitment.group_hr_recruitment_user'):
            res.append(self.env.ref('hr_recruitment.menu_hr_job_position').id)
        elif self.env.user.has_group('hr_recruitment.group_hr_recruitment_user'):
            res.append(self.env.ref('hr_recruitment.menu_hr_job_position_interviewer').id)
=======
        job_menu = self.env.ref('hr_recruitment.menu_hr_job_position', raise_if_not_found=False)
        int_menu = self.env.ref('hr_recruitment.menu_hr_job_position_interviewer', raise_if_not_found=False)
        if job_menu and self.env.user.has_group('hr_recruitment.group_hr_recruitment_interviewer') and not self.env.user.has_group('hr_recruitment.group_hr_recruitment_user'):
            res.append(job_menu.id)
        elif int_menu and self.env.user.has_group('hr_recruitment.group_hr_recruitment_user'):
            res.append(int_menu.id)
>>>>>>> 7c5efd7a9ab9bceb79ec073dccee11157a4e1601
        return res
