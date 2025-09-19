# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo import api, models
from odoo.tools import SQL, split_every


class IrModuleModule(models.Model):
    _inherit = 'ir.module.module'

    @api.model
    def _load_module_terms(self, modules, langs, overwrite=False, imported_module=False):
        # Add missing website_sale-specific translations

        res = super()._load_module_terms(
            modules, langs, overwrite=overwrite, imported_module=imported_module,
        )

        langs = [lang for lang in langs if lang != 'en_US']  # keep translatable langs only
        if not (langs and modules):
            return res

        def set_field(field):
            fname = SQL.identifier(field.name)
            lang_items = (
                SQL('%(lang)s, o_step.%(fname)s->>%(lang)s', lang=lang, fname=fname)
                for lang in langs
            )
            # PSQL functions take 100 args max, and we're generating 2 per lang
            batched_lang_items = split_every(50, lang_items)
            update_jsonb = SQL(' || ').join(
                SQL('jsonb_build_object(%s)', SQL(', ').join(batch))
                for batch in batched_lang_items
            )
            fst, snd = SQL('step.%(fname)s', fname=fname), SQL('%s', update_jsonb)
            if overwrite:  # use updated translations first
                fst, snd = snd, fst
            return SQL('%(fname)s = %(snd)s || %(fst)s', fname=fname, snd=snd, fst=fst)

        set_fields = SQL(', ').join(
            set_field(field)
            for field in self.env['website.checkout.step']._fields.values()
            if field.translate
        )
        self.env.cr.execute(SQL(
            '''
            UPDATE website_checkout_step step
               SET %(set_fields)s
              FROM website_checkout_step o_step
              JOIN website_checkout_step s_step
                ON o_step.step_href = s_step.step_href
             WHERE o_step.website_id IS NULL
               AND s_step.website_id IS NOT NULL
               AND step.id = s_step.id
            ''',
            set_fields=set_fields,
        ))
        return res
