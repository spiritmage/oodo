import { patch } from "@web/core/utils/patch";
import { selfOrderIndex } from "@pos_self_order/app/self_order_index";
import { EventProductPage } from "@pos_self_order_event/app/pages/event_product/event_product";

patch(selfOrderIndex, {
    components: {
        ...selfOrderIndex.components,
        EventProductPage,
    },
});
