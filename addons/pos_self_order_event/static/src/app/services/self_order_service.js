import { patch } from "@web/core/utils/patch";
import { SelfOrder } from "@pos_self_order/app/services/self_order_service";
import { EventEvent } from "@pos_event/app/models/event_event";
import { getOrderLineValues } from "../services/card_utils";

patch(SelfOrder.prototype, {
    async setup(...args) {
        await super.setup(...args);
        this.data.connectWebSocket("UPDATE_AVAILABLE_SEATS", (data) => {
            EventEvent.updateSeats(this.models, data);
        });
    },
    initData() {
        EventEvent.createDummyProductForEvents(this.models, { selfOrderMode: true });
        super.initData();
        for (const categoryId in this.productByCategIds) {
            this.productByCategIds[categoryId] = this.productByCategIds[categoryId].filter(
                (product) => product.self_order_visible !== false
            );
        }
    },

    async addToCart(
        productTemplate,
        qty,
        customer_note,
        selectedValues = {},
        customValues = {},
        comboValues = {}
    ) {
        if (productTemplate.service_tracking !== "event") {
            return super.addToCart(
                productTemplate,
                qty,
                customer_note,
                selectedValues,
                customValues,
                comboValues
            );
        }
        const values = getOrderLineValues(
            this,
            productTemplate,
            qty,
            customer_note,
            selectedValues,
            customValues,
            comboValues
        );

        const newLine = this.models["pos.order.line"].create(values);

        const lineToMerge = this.currentOrder.lines.find(
            (l) => l.canBeMergedWith(newLine) && l.id !== newLine.id
        );
        if (lineToMerge) {
            lineToMerge.setQuantity(lineToMerge.qty + newLine.qty);
            newLine.delete();
        }
        return newLine;
    },
});
