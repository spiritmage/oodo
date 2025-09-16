import { Interaction } from '@web/public/interaction';
import { registry } from '@web/core/registry';
import { redirect } from '@web/core/utils/urls';

export class WebsiteSale extends Interaction {
    static selector = '.oe_website_sale';
    dynamicContent = {
        '.o_wsale_products_searchbar_form': { 't-on-submit': this.onSubmitSaleSearch },
        'form[name="o_wsale_confirm_order"]': {
            't-on-submit': this.locked(this.onClickConfirmOrder),
        },
    };

    /**
     * Update the URL search params based on the search query.
     *
     * @param {Event} ev
     */
    onSubmitSaleSearch(ev) {
        if (!this.el.querySelector('.dropdown_sorty_by')) return;
        const form = ev.currentTarget;
        if (!ev.defaultPrevented && !form.matches('.disabled')) {
            ev.preventDefault();
            const url = new URL(form.action);
            const searchParams = url.searchParams;
            if (form.querySelector('[name=noFuzzy]')?.value === 'true') {
                searchParams.set('noFuzzy', 'true');
            }
            const input = form.querySelector('input.search-query');
            searchParams.set(input.name, input.value);
            redirect(`${url.pathname}?${searchParams.toString()}`);
        }
    }

    /**
     * Prevent multiple clicks on the confirm button when the form is being submitted.
     *
     * @param {Event} ev
     */
    onClickConfirmOrder(ev) {
        const button = ev.currentTarget.querySelector('button[type="submit"]');
        button.disabled = true;
        // TODO(loti): "random" timeout seems brittle.
        this.waitForTimeout(() => button.disabled = false, 5000);
    }
}

registry.category('public.interactions').add('website_sale.website_sale', WebsiteSale);
