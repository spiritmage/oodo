# Part of Odoo. See LICENSE file for full copyright and licensing details.
import base64
import json

from odoo.addons.payment import utils as payment_utils
from odoo.addons.payment_redsys.tests.common import RedsysCommon

from odoo.tests import tagged


@tagged('post_install', '-at_install')
class TestPaymentTransaction(RedsysCommon):

    def test_compute_reference_respect_constraints(self):
        """The computed reference must be between 9 and 12 alphanumeric characters."""

        tx = self._create_transaction(flow='redirect')
        redsys_reference = tx._compute_reference(provider_code='redsys')
        self.assertTrue(9 <= len(redsys_reference) <= 12)
        self.assertTrue(redsys_reference.isalnum())

    def test_merchant_parameters_correctly_encoded(self):
        """Test that the merchant parameters are correctly encoded to base64."""

        tx = self._create_transaction(flow='redirect')
        rendering_values = tx._get_specific_rendering_values(tx._get_processing_values())
        encoded_merchant_parameters = rendering_values.get('merchant_parameters')
        merchant_parameters = json.loads(base64.b64decode(encoded_merchant_parameters).decode('utf-8'))
        converted_amount = payment_utils.to_minor_currency_units(tx.amount, tx.currency_id)
        self.assertEqual(merchant_parameters.get('DS_MERCHANT_AMOUNT'), str(converted_amount))
        self.assertEqual(merchant_parameters.get('DS_MERCHANT_CURRENCY'), tx.currency_id.iso_numeric)
        self.assertEqual(merchant_parameters.get('DS_MERCHANT_ORDER'), tx.reference)

    def test_search_by_reference_returns_tx(self):
        """Test that the transaction is returned from the payment data."""

        tx = self._create_transaction(flow='redirect')
        tx_found = self.env['payment.transaction']._search_by_reference(
            'redsys', self.payment_data
        )
        self.assertEqual(tx, tx_found)

    def test_apply_updates_confirms_transaction(self):
        """Test that the transaction state is set to 'done' when the payment data indicate a
        successful payment."""

        tx = self._create_transaction(flow='redirect')
        tx._apply_updates(self.payment_data)
        self.assertEqual(tx.state, 'done')

