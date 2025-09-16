# Part of Odoo. See LICENSE file for full copyright and licensing details.
import base64
import json
from unittest.mock import patch

from odoo.addons.payment.tests.http_common import PaymentHttpCommon
from odoo.addons.payment_redsys.controllers.main import RedsysController
from odoo.addons.payment_redsys.tests.common import RedsysCommon

from odoo.tests import tagged
from odoo.tools import mute_logger


@tagged('post_install', '-at_install')
class TestProcessingFlows(RedsysCommon, PaymentHttpCommon):

    @mute_logger('odoo.addons.payment_redsys.controllers.main')
    def test_redirect_notification_triggers_processing(self):
        """Test that receiving a valid redirect notification triggers the processing of the
        payment data."""
        self._create_transaction('redirect')
        url = self._build_url(RedsysController._return_url)
        encoded_data = {
            'Ds_MerchantParameters': base64.b64encode(json.dumps(self.payment_data).encode()).decode()
        }
        with patch(
                'odoo.addons.payment.models.payment_transaction.PaymentTransaction._process'
        ) as process_mock:
            with patch(
                    'odoo.addons.payment_redsys.controllers.main.RedsysController._verify_signature',
            ):
                self._make_http_get_request(url, params=encoded_data)
                self.assertEqual(process_mock.call_count, 1)
