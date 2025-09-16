import { registry } from '@web/core/registry';
import { stepUtils } from '@web_tour/tour_service/tour_utils';
import {
    configuratorTourUtils,
    productConfiguratorTourUtils,
} from '@sale/js/tours/product_configurator_tour_utils';
import tourUtils from '@sale/js/tours/tour_utils';

registry.category('web_tour.tours').add('sale_order_keep_uom_on_variant_wizard_quantity_change', {
    steps: () => [
        {
            trigger: 'td.o_sol_product_many2one_cell[name="product_template_id"]',
            run: 'click',
        },
        tourUtils.editConfiguration(),
        configuratorTourUtils.increaseProductQuantity("Test Product with Variants"),
        ...productConfiguratorTourUtils.saveConfigurator(),
        ...stepUtils.saveForm(),
    ],
});
