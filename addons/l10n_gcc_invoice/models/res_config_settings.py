from odoo import api, fields, models


class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    l10n_gcc_dual_language_invoice = fields.Boolean(related='company_id.l10n_gcc_dual_language_invoice', readonly=False)
    l10n_gcc_country_is_gcc = fields.Boolean(related='company_id.l10n_gcc_country_is_gcc')

    @api.onchange('l10n_gcc_dual_language_invoice')
    def _onchange_l10n_gcc_dual_language_invoice(self):
        if self.l10n_gcc_dual_language_invoice:
            self.env['res.lang']._activate_lang('ar_001')
