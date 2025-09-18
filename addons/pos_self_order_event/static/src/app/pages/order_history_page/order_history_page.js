import { patch } from "@web/core/utils/patch";
import { OrdersHistoryPage } from "@pos_self_order/app/pages/order_history_page/order_history_page";
import { useService } from "@web/core/utils/hooks";
import { rpc } from "@web/core/network/rpc";
import { browser } from "@web/core/browser/browser";

patch(OrdersHistoryPage.prototype, {
    async setup() {
        super.setup();
        this.notification = useService("notification");
    },

    async downloadOrderTickets(line) {
        try {
            const orderId = line.order_id.id;
            const eventTicketId = line.event_ticket_id?.id;

            const ticketInfo = await rpc("/pos-self-order/get-order-registrations-data", {
                access_token: this.selfOrder.access_token,
                order_id: orderId,
                event_ticket_id: eventTicketId,
            });

            if (!ticketInfo) {
                this.notification.add("No tickets found for this line", { type: "warning" });
                return;
            }

            const { event_id, registration_ids, tickets_hash } = ticketInfo;
            const url = `/event/${event_id}/my_tickets?registration_ids=${JSON.stringify(
                registration_ids
            )}&tickets_hash=${tickets_hash}`;
            browser.open(url, "_blank");
        } catch (e) {
            console.error("Download tickets failed:", e);
            this.notification.add("Could not download tickets", { type: "danger" });
        }
    },
});
