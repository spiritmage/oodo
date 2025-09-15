import { patch } from '@web/core/utils/patch';
import { AddToCart } from '@website_sale/interactions/add_to_cart';

patch(AddToCart.prototype, {
    /**
     * Recomputes the combination after adding a product to the cart
     */
    async addToCart(ev) {
        const quantity = await this.waitFor(super.addToCart(...arguments));
        if (document.querySelector('div.availability_messages')) {
            await this.waitFor(this._getCombinationInfo(ev));
        }
        return quantity;
    },
});
