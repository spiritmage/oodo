import { ProductScreen } from "@point_of_sale/app/screens/product_screen/product_screen";
import { patch } from "@web/core/utils/patch";

patch(ProductScreen.prototype, {
    getNumpadButtons() {
        const buttons = super.getNumpadButtons();
        buttons.forEach((button) => {
            ["quantity", "discount"].includes(button.value) &&
                (button.disabled =
                    button.disabled || this.currentOrder?.getSelectedOrderline()?.isDiscountLine);
        });
        return buttons;
    },
});
