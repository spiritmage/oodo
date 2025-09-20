import { models } from "@web/../tests/web_test_helpers";

export class ProductCombo extends models.ServerModel {
    _name = "product.combo";

    _load_pos_data_fields() {
        return ["id", "name", "combo_item_ids", "base_price", "qty_free", "qty_max"];
    }

    _records = [
        {
            id: 1,
            name: "Chairs Combo",
            combo_item_ids: [1, 2],
            base_price: 100,
            qty_free: 0,
            qty_max: 10,
        },
        {
            id: 2,
            name: "Desks Combo",
            combo_item_ids: [3, 4],
            base_price: 200,
            qty_free: 1,
            qty_max: 1,
        },
        {
            id: 3,
            name: "Extra Combo",
            qty_max: 4,
            qty_free: 2,
            base_price: 10,
            combo_item_ids: [5, 6, 7],
        },
    ];
}
