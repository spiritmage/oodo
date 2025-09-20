
from odoo import tests
from odoo.addons.stock.tests.common import TestStockCommon


class TestReportStockReception(TestStockCommon, tests.TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.customer_location = cls.env.ref('stock.stock_location_customers')
        cls.supplier_location = cls.env.ref('stock.stock_location_suppliers')

    def test_stock_reception_partial_available_move_assign(self):
        """
        """
        self.env['stock.quant']._update_available_quantity(self.productA, self.warehouse_1.lot_stock_id.child_ids, 2.0)
        picking_out = self.env['stock.picking'].create({
            'picking_type_id': self.ref('stock.picking_type_out'),
            'location_id': self.warehouse_1.lot_stock_id.id,
            'location_dest_id': self.customer_location.id,
            'state': 'draft',
        })
        self.env.ref('stock.picking_type_out').reservation_method = 'at_confirm'
        out_move = self.env['stock.move'].create({
            'name': 'test_out_1',
            'picking_id': picking_out.id,
            'product_id': self.productA.id,
            'product_uom': self.uom_unit.id,
            'product_uom_qty': 3.0,
        })
        picking_out.action_confirm()
        picking_out.action_assign()
        picking_in = self.env['stock.picking'].create({
            'picking_type_id': self.ref('stock.picking_type_in'),
            'location_id': self.supplier_location.id,
            'location_dest_id': self.warehouse_1.lot_stock_id.id,
            'state': 'draft',
        })
        in_move = self.env['stock.move'].create({
            'name': 'test_in',
            'picking_id': picking_in.id,
            'product_id': self.productA.id,
            'product_uom': self.uom_unit.id,
            'product_uom_qty': 1.0,
            'state': 'confirmed',
        })
        in_move._action_assign()
        picking_in.button_validate()
        self.env['report.stock.report_reception'].action_assign(out_move.ids, [1.0], in_move.ids)
        self.assertEqual(picking_out.move_ids.mapped('quantity'), [1.0, 2.0])
        self.env['report.stock.report_reception'].action_unassign(out_move.id, 1, in_move.ids)
        self.assertEqual(picking_out.move_ids.mapped('quantity'), [0.0, 2.0])
        self.env['report.stock.report_reception'].action_assign(out_move.ids, [1.0], in_move.ids)
        self.assertEqual(picking_out.move_ids.mapped('quantity'), [1.0, 2.0])
