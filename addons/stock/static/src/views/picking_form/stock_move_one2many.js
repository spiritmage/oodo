import { registry } from "@web/core/registry";
import { ListRenderer } from "@web/views/list/list_renderer";
import { X2ManyField, x2ManyField } from "@web/views/fields/x2many/x2many_field";
import { ProductNameAndDescriptionListRendererMixin } from "@product/product_name_and_description/product_name_and_description";
import { user } from "@web/core/user";
import { patch } from "@web/core/utils/patch";
<<<<<<< 116106e8962de0701080d0395c8203aae2444709
||||||| 45fcd9716fe8cabd4db2ddbdf54caa8f69d5a013
import { useOwnedDialogs, useService } from "@web/core/utils/hooks";
import { SelectCreateDialog } from "@web/views/view_dialogs/select_create_dialog";
import { _t } from "@web/core/l10n/translation";
=======
import { useOwnedDialogs, useService } from "@web/core/utils/hooks";
import { onWillStart } from "@odoo/owl";
import { SelectCreateDialog } from "@web/views/view_dialogs/select_create_dialog";
import { _t } from "@web/core/l10n/translation";
>>>>>>> b64f47faa52373310063d1007dffa8a96764d5cd

export class MovesListRenderer extends ListRenderer {
    setup() {
        super.setup();
        this.descriptionColumn = "description_picking";
        this.productColumns = ["product_id", "product_template_id"];
<<<<<<< 116106e8962de0701080d0395c8203aae2444709
||||||| 45fcd9716fe8cabd4db2ddbdf54caa8f69d5a013
        this.pickingId = this.props.list.context.default_picking_id || 0;
        this.locationId = this.props.list.context.default_location_id || 0;
    }

    async onClickMovePackage() {
        if (!this.pickingId) {
            await this.forceSave();
        }
        const domain = [];
        if (this.locationId) {
            domain.push(["location_id", "child_of", this.locationId]);
        }
        this.addDialog(SelectCreateDialog, {
            title: _t("Select Packages to Move"),
            noCreate: true,
            multiSelect: true,
            resModel: "stock.package",
            domain,
            context: {
                list_view_ref: "stock.stock_package_view_add_list",
            },
            onSelected: async (resIds) => {
                if (resIds.length) {
                    const done = await this.orm.call("stock.picking", "action_add_entire_packs", [
                        [this.pickingId],
                        resIds,
                    ]);
                    if (done) {
                        await this.actionService.doAction({
                            type: "ir.actions.client",
                            tag: "soft_reload",
                        });
                    }
                }
            },
        });
    }

    get canAddPackage() {
        return (
            !["done", "cancel"].includes(this.props.list.context.picking_state) &&
            this.props.list.context.picking_type_code !== "incoming"
        );
    }

    async forceSave() {
        // This means the record hasn't been saved once, but we need the picking id to know for which picking we create the move lines.
        const record = this.env.model.root;
        await record.save();
        this.pickingId = record.data.id;
        this.locationId = record.data.location_id?.id;
=======
        this.pickingId = this.props.list.context.default_picking_id || 0;
        this.locationId = this.props.list.context.default_location_id || 0;

        onWillStart(async () => {
            this.hasPackageActive = await user.hasGroup("stock.group_tracking_lot");
        });
    }

    async onClickMovePackage() {
        if (!this.pickingId) {
            await this.forceSave();
        }
        const domain = [];
        if (this.locationId) {
            domain.push(["location_id", "child_of", this.locationId]);
        }
        this.addDialog(SelectCreateDialog, {
            title: _t("Select Packages to Move"),
            noCreate: true,
            multiSelect: true,
            resModel: "stock.package",
            domain,
            context: {
                list_view_ref: "stock.stock_package_view_add_list",
            },
            onSelected: async (resIds) => {
                if (resIds.length) {
                    const done = await this.orm.call("stock.picking", "action_add_entire_packs", [
                        [this.pickingId],
                        resIds,
                    ]);
                    if (done) {
                        await this.actionService.doAction({
                            type: "ir.actions.client",
                            tag: "soft_reload",
                        });
                    }
                }
            },
        });
    }

    get canAddPackage() {
        return (
            this.hasPackageActive &&
            !["done", "cancel"].includes(this.props.list.context.picking_state) &&
            this.props.list.context.picking_type_code !== "incoming"
        );
    }

    async forceSave() {
        // This means the record hasn't been saved once, but we need the picking id to know for which picking we create the move lines.
        const record = this.env.model.root;
        await record.save();
        this.pickingId = record.data.id;
        this.locationId = record.data.location_id?.id;
>>>>>>> b64f47faa52373310063d1007dffa8a96764d5cd
    }
}

patch(MovesListRenderer.prototype, ProductNameAndDescriptionListRendererMixin);

export class StockMoveX2ManyField extends X2ManyField {
    static components = { ...X2ManyField.components, ListRenderer: MovesListRenderer };
}


export const stockMoveX2ManyField = {
    ...x2ManyField,
    component: StockMoveX2ManyField,
};

registry.category("fields").add("stock_move_one2many", stockMoveX2ManyField);
