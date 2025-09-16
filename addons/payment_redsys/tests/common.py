# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.addons.payment.tests.common import PaymentCommon


class RedsysCommon(PaymentCommon):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()

        cls.redsys = cls._prepare_provider('redsys', update_values={
            'redsys_merchant_code': '99999999',
            'redsys_merchant_terminal': '777',
            'redsys_secret_key': 'a1b2c3d4e5f6g7h8a1b2c3d4e5f6g7h8',
        })

        cls.provider = cls.redsys

        cls.payment_data = {
            'Ds_Order': 'Test Transaction',
            'Ds_Card_Brand': 'VISA',
            'Ds_Response': '0000',  # Payment accepted
        }
