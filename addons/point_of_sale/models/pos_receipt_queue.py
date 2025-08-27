# Part of Odoo. See LICENSE file for full copyright and licensing details.
import logging
import re

from odoo import api, fields, models


_logger = logging.getLogger(__name__)


class PosReceiptQueue(models.TransientModel):
    # Transcient model for receipts queue for Epson Server Direct Print
    _name = 'pos.receipt.queue'

    _description = 'Point of Sale Receipt Queue'
    _transient_max_count = 50  # 1 record per pos config
    _transient_max_hours = 0.1  # 6 minutes

    receipt = fields.Text(string="Receipt")
    pos_config_id = fields.Char(string="POS Config ID")
    n_receipts = fields.Integer(string="N contained receipts", default=1)

    @api.model
    def add_receipt_to_print_queue(self, pos_config_id, new_receipt):
        """This method is called by the POS to add a receipt to the print queue.

        :param pos_config_id: The POS configuration id to identify the print queue.
        :param new_receipt: The receipt content to print.
        :return: A dictionary with the status of the operation.
        """
        existing_receipt_queue = self.search([
            ('pos_config_id', '=', pos_config_id),
        ], limit=1)
        if not existing_receipt_queue:
            # Create a new receipt queue entry
            receipt_params = {
                'pos_config_id': pos_config_id,
                'receipt': new_receipt,
            }
            self.sudo().create(receipt_params)
        else:
            # Protect against the situation where too much receipts are queued and noone is printing
            if existing_receipt_queue.n_receipts >= 30:
                existing_receipt_queue.n_receipts = 0
                existing_receipt_queue.receipt = new_receipt
            else:
                # Extract the <ePOSPrint>...</ePOSPrint> block from the new receipt
                match = re.search(r"<ePOSPrint>.*?</ePOSPrint>", new_receipt, re.DOTALL)
                if match:
                    epos_print_block = match.group(0)
                    # Insert the new receipt in the existing one in the receipt queue before the </PrintRequestInfo> tag
                    before, sep, after = existing_receipt_queue.receipt.rpartition("</PrintRequestInfo>")
                    if sep:
                        new_xml = before + epos_print_block + sep + after
                        existing_receipt_queue.receipt = new_xml
                        existing_receipt_queue.n_receipts += 1
        return {"status": "success", "message": "Receipt added to print queue."}
