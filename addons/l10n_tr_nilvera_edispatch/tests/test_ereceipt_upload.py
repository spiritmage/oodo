import base64

from odoo import fields
from odoo.tests import tagged
from odoo.tools import file_open

from odoo.addons.stock.tests.common import TestStockCommon


@tagged('post_install_l10n', 'post_install', '-at_install')
class TestTRNilveraEreceiptUpload(TestStockCommon):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.tr_country_id = cls.ModelDataObj._xmlid_to_res_id('base.tr')
        cls.receipt_partner = cls.PartnerObj.with_context(no_vat_validation=True).create({
            'name': 'Test Kurum İki',
            'country_id': cls.tr_country_id,
            'vat': '1234567802',
        })
        cls.driver_partner = cls.PartnerObj.create({
            'name': 'Test Driver',
            'country_id': cls.tr_country_id,
            'vat': '11234570890',
        })
        cls.uom_grm = cls.ModelDataObj._xmlid_to_res_id('uom.product_uom_gram')
        cls.move_product = cls.ProductObj.create({
            'name': 'Product in GRM',
            'type': 'product',
            'uom_id': cls.uom_grm,
        })
        cls.uom_unit = cls.ModelDataObj._xmlid_to_res_id('uom.product_uom_unit')
        cls.uom_kgm = cls.ModelDataObj._xmlid_to_res_id('uom.product_uom_kgm')

    def test_ereceipt_xml_without_errors_upload(self):
        with file_open('l10n_tr_nilvera_edispatch/tests/test_files/test_ereceipt.xml', 'rb') as f:
            ereceipt_xml = self.env['ir.attachment'].create({
                'name': 'E-Receipt Without Errors',
                'type': 'binary',
                'datas': base64.b64encode(f.read()),
            })

        result = self.env['stock.picking'].l10n_tr_import_ereceipts(ereceipt_xml.ids)
        self.assertEqual(bool(result.get('action')), True)
        self.assertEqual(result.get('skipped_xmls'), None)

        picking = self.env['stock.picking'].browse([result['action'].get('res_id')])

        self.assertRecordValues(picking, self._get_expected_record_values())
        self.assertRecordValues(
            picking.move_ids_without_package,
            [
                {
                    'product_uom_qty': quantity,
                    'product_uom': uom,
                    'location_id': self.supplier_location,
                    'location_dest_id': self.stock_location,
                }
                for quantity, uom in [(1.0, self.uom_unit), (3.0, self.uom_kgm), (4.0, self.uom_grm)]
            ],
        )
        self.assertRecordValues(
            picking.l10n_tr_nilvera_seller_supplier_id,
            [{
                'name': 'Test Seller',
                'country_id': self.tr_country_id,
                'vat': '1234567800',
                'zip': '62800',
            }],
        )
        self.assertRecordValues(
            picking.l10n_tr_nilvera_buyer_id,
            [{
                'name': 'Test Buyer',
                'country_id': self.ModelDataObj._xmlid_to_res_id('base.us'),
                'vat': '12345678992',
                'zip': False,
                'l10n_tr_nilvera_edispatch_customs_zip': '34580',
            }],
        )
        self.assertRecordValues(picking.l10n_tr_nilvera_driver_ids, self._get_ereciept_drivers())
        self.assertRecordValues(picking.l10n_tr_nilvera_trailer_plate_ids, self._get_trailer_plates())

    def _get_expected_record_values(self):
        warehouse_id = self.env.user._get_default_warehouse_id()
        return [{
            'partner_id': self.receipt_partner.id,
            'picking_type_id': warehouse_id.in_type_id.id,
            'location_dest_id': warehouse_id.lot_stock_id.id,
            'scheduled_date': fields.Datetime.from_string('2025-07-29 11:30:00'),
            'origin': 'EIT2025000000009',
        }]

    def _get_picking_buyer_partner(self):
        return [{
            'name': 'Test Buyer',
            'country_id': self.ModelDataObj._xmlid_to_res_id('base.us'),
            'vat': '12345678992',
            'zip': False,
            'l10n_tr_nilvera_edispatch_customs_zip': '34580',
        }]

    def _get_ereciept_drivers(self):
        return [
            {
                'name': 'Test Driver',
                'country_id': self.tr_country_id,
                'vat': '11234570890',
            },
            {
                'name': 'Test Driver2',
                'country_id': self.tr_country_id,
                'vat': '22345670891',
            },
        ]

    def _get_trailer_plates(self):
        return [
            {'name': 'PL01', 'plate_number_type': 'trailer'},
            {'name': 'PL02', 'plate_number_type': 'trailer'},
        ]
