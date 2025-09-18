import { getOrderLineValues as originalGetOrderLineValues } from "@pos_self_order/app/services/card_utils";

export const getOrderLineValues = function (
    selfOrder,
    productTemplate,
    qty,
    customer_note,
    selectedValues = {},
    customValues = {},
    comboValues = {}
) {
    const values = originalGetOrderLineValues(
        selfOrder,
        productTemplate,
        qty,
        customer_note,
        selectedValues,
        customValues,
        comboValues
    );

    if (customValues?.event_price !== undefined) {
        values.price_unit = customValues.event_price;
    }
    if (customValues?.event_ticket_id !== undefined) {
        values.event_ticket_id = customValues.event_ticket_id;
    }
    return values;
};
