// Part of Odoo. See LICENSE file for full copyright and licensing details.
import { Base } from "@point_of_sale/app/models/related_models";
import { registry } from "@web/core/registry";

export class EventEvent extends Base {
    static pythonModel = "event.event";

    static updateSeats(models, data) {
        for (const ev of data) {
            const event = models["event.event"].get(ev.event_id);
            if (!event) {
                continue;
            }
            event.seats_available = ev.seats_available;

            for (const ticket of ev.event_ticket_ids) {
                const eventTicket = models["event.event.ticket"].get(ticket.ticket_id);
                if (eventTicket) {
                    eventTicket.seats_available = ticket.seats_available;
                }
            }

            for (const slot of ev.event_slot_ids) {
                const eventSlot = models["event.slot"].get(slot.slot_id);
                if (eventSlot) {
                    eventSlot.seats_available = slot.seats_available;
                }
            }
        }
    }

    static createDummyProductForEvents(models, opts = {}) {
        for (const event of models["event.event"].getAll()) {
            const eventTicketWithProduct = event.event_ticket_ids.filter(
                (ticket) => ticket.product_id
            );
            if (!eventTicketWithProduct.length) {
                continue;
            }

            const categIds = eventTicketWithProduct.flatMap(
                (ticket) => ticket.product_id.pos_categ_ids
            );
            const taxeIds = eventTicketWithProduct.flatMap((ticket) => ticket.product_id.taxes_id);

            models["product.template"].create({
                id: `dummy_${event.id}`,
                available_in_pos: true,
                display_name: event.name,
                name: event.name,
                pos_categ_ids: categIds.map((categ) => ["link", categ]),
                taxes_id: taxeIds.map((tax) => ["link", tax]),
                _event_id: event.id,
                ...(opts.selfOrderMode
                    ? { self_order_available: true, self_order_visible: true }
                    : {}),
            });

            // Disable original ticket products
            for (const ticket of event.event_ticket_ids) {
                const productTmpl = ticket.product_id?.product_tmpl_id;
                if (productTmpl) {
                    if (opts.selfOrderMode) {
                        productTmpl.self_order_visible = false;
                    } else {
                        productTmpl.available_in_pos = false;
                    }
                }
            }
        }
    }
}

registry.category("pos_available_models").add(EventEvent.pythonModel, EventEvent);
