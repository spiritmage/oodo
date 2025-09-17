import { TicketScreen } from "@point_of_sale/app/screens/ticket_screen/ticket_screen";
import { patch } from "@web/core/utils/patch";

patch(TicketScreen.prototype, {
    getFilteredOrderList() {
        const orders = super.getFilteredOrderList(...arguments);
        orders.forEach((o) => {
            if (
                (o.pos_reference.includes("Self-Order") || o.pos_reference.includes("Kiosk")) &&
                !o.online_payment_method_id &&
                !o.last_order_preparation_change.lines.length
            ) {
                o.updateLastOrderChange();
            }
        });
        return orders;
    },
});
