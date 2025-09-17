import { ProductCatalogKanbanController } from "@product/product_catalog/kanban_controller";
import { onWillStart, useState, useSubEnv, useEffect, onRendered } from "@odoo/owl";
import { useDebounced } from "@web/core/utils/timing";
import { useBus } from "@web/core/utils/hooks";
const { DateTime } = luxon;

function toServerDatetime(datetime) {
    return new Date(datetime).toISOString().slice(0, 19).replace("T", " ");
}

/* Controller reacts to most UI events on product catalog view (eg. next page, filters, suggestion changes),
 * pass suggestion inputs to backend through context, and reorders kanban records based on backend computations.
 * Eg. Toggle suggest OFF -> loose suggest ctx -> product.suggested_qty set to 0 -> re-render normal catalog
 * Context passed to product.product AND purchase.order (see ./kaban_model.js) because record card is based on
 * both product.product (eg. monthly demand, forecast) and purchase.order (card highlighted, Add button) */
export class PurchaseSuggestCatalogKanbanController extends ProductCatalogKanbanController {
    setup() {
        super.setup();
        this.state = useState({
            numberOfDays: this.props.context.vendor_suggest_days,
            basedOn: this.props.context.vendor_suggest_based_on,
            percentFactor: this.props.context.vendor_suggest_percent,
            poState: this.props.context.product_catalog_order_state,
            totalEstimatedPrice: 0.0,
            currencyId: this.props.context.product_catalog_currency_id,
            digits: this.props.context.product_catalog_digits,
            vendorName: this.props.context.vendor_name,
            suggestToggle: this._loadSuggestToggleState(),
        });

        onWillStart(async () => {
            this._baseContext = { ...this.model.config.context }; // For resetting when suggest is off
            this._firstEffectRun = true;
            this._firstEffectRun2 = true;
        });

        // On every UI change reorder grid if it is not ordered
        onRendered(async () => {
            if (this.state.suggestToggle.isOn) {
                await this._reorderKanbanGrid(); // idempotent reorder
            }
        });

        /** Computes and reloads suggestion using what the user sees (searchModel domain)
         * ie. all products suggested_qty computed but only the ones in search domain displayed */
        this._kanbanReload = async (reload = true) => {
            if (reload) {
                this.env.searchModel.searchPanelInfo.shouldReload = true; // Need to reload categories if new value change available cat
                this.env.searchModel.globalContext = this._getCatalogContext();
                this.env.searchModel._notify(); // Reload the Kanban with ctx and domain
                this.env.searchModel.searchPanelInfo.shouldReload = false;
            }
        };

        // Reload using a 300ms delay to avoid rendering entire kanban on each digit change
        this._debouncedKanbanReload = useDebounced(async () => {
            this._kanbanReload();
        }, 300); // Enough to type eg. 110 in percent input without rendering 3 times

        useEffect(
            () => {
                if (this.state.suggestToggle.isOn && !this._firstEffectRun2) {
                    this._debouncedKanbanReload(); // Don't reload on first load if suggest off
                }
                this._firstEffectRun2 = false;
            },
            () => [this.state.basedOn, this.state.numberOfDays, this.state.percentFactor]
        );

        useEffect(
            () => {
                const isOn = this.state.suggestToggle.isOn;
                const rld = this._toggleFilters(["suggested", "products_in_purchase_order"], isOn);
                if (!this._firstEffectRun) {
                    this._kanbanReload(!rld); // Filter changes trigger reload on their own
                }
                this._firstEffectRun = false;
            },
            () => [this.state.suggestToggle.isOn]
        );

        // Recompute Kanban on filter changes (incl. sidebar category filters)
        useBus(this.env.searchModel, "update", () => {
            this.env.searchModel.globalContext = this._getCatalogContext(); // so compute has the correct context
            if (this.state.suggestToggle.isOn) {
                this._computeTotalEstimatedPrice();
            }
        });

        const onAddAll = async () => {
            await this.model.orm.call(
                "purchase.order",
                "action_purchase_order_suggest",
                [this._baseContext["product_catalog_order_id"], this.env.searchModel.domain],
                { context: this._getCatalogContext() }
            );
            const rld = this._toggleFilters(["suggested", "products_in_purchase_order"], true);
            this._kanbanReload(!rld); // Filter changes trigger reload on their own
        };

        useSubEnv({
            suggest: this.state,
            addAllProducts: onAddAll,
        });
    }

    /** On pagination change (eg. left and right arrow) */
    async onUpdatedPager() {
        this._kanbanReload();
    }

    async _computeTotalEstimatedPrice() {
        const product_prices = await this.orm.searchRead(
            "product.product",
            this.env.searchModel.domain,
            ["suggest_estimated_price"],
            { context: this._getCatalogContext() }
        );
        this.state.totalEstimatedPrice = product_prices.reduce(
            (sum, p) => sum + Number(p.suggest_estimated_price || 0),
            0
        );
    }

    /**
     * Moves records with suggested_qty > 0 to the front, keeping original order if
     * the records are not already in order. Works with normal and group filters but
     * not accross pagination (eg if 41st record has suggested qty > 0 it won't show).
     * @returns {null} Forces a render by not sorting in place if not already in order.
     */
    async _reorderKanbanGrid() {
        const sortBySuggested = (list) => {
            const suggestProducts = list.filter((record) => record.data.suggested_qty > 0);
            const notSuggestedProducts = list.filter((record) => record.data.suggested_qty == 0);
            return [...suggestProducts, ...notSuggestedProducts];
        };

        const isGroupFilterOff = this.model.config.groupBy.length === 0;
        if (isGroupFilterOff) {
            if (!this._isKanbanOrdered(this.model.root.records)) {
                this.model.root.records = sortBySuggested(this.model.root.records);
            }
        } else {
            for (const group of this.model.root.groups || []) {
                if (!this._isKanbanOrdered(group.list.records)) {
                    group.list.records = sortBySuggested(group.list.records);
                }
            }
        }
    }

    /** Returns true if all suggested products are before not suggested */
    _isKanbanOrdered(records) {
        let lastSuggested = false;
        for (const record of records) {
            const isProductSuggested = (record.data.suggested_qty || 0) > 0;
            if (!isProductSuggested) {
                lastSuggested = true;
            } else if (lastSuggested) {
                return false; // If we see again suggested after 1st non suggested
            }
        }
        return true;
    }

    /** Toggles searchModel filters based on filter name and desired state
     * @param {Array[string]} filterNames eg. ["suggested"]
     * @param {boolean} turnOn eg. toggles filter "On" if turnOn = true and filter is currently "Off"
     * @return {boolean} returns true if we toggled a filter and false if we didn't
     */
    _toggleFilters(filterNames, turnOn) {
        const sm = this.env.searchModel;
        sm.globalContext = this._getCatalogContext(); // so compute (suggested_qty) has context

        const searchFilters = new Map(Object.values(sm.searchItems).map((i) => [i.name, i]));
        const activeFilters = new Set(sm.query.map((q) => q.searchItemId));

        const toToggle = [];
        for (const name of filterNames) {
            const item = searchFilters.get(name);
            const isOn = activeFilters.has(item.id);
            if ((turnOn && !isOn) || (!turnOn && isOn)) {
                toToggle.push(item.id);
            }
        }

        for (let i = 0; i < toToggle.length; i++) {
            const isLast = i === toToggle.length - 1;
            sm.blockNotification = !isLast;
            sm.toggleSearchItem(toToggle[i]);
        }

        const anyToggle = toToggle.length === 0 ? false : true;
        return anyToggle;
    }

    /**
     * Packs the suggest parameters in a object to pass to backend (product & purchase_order models)
     * @returns {Object} base context if suggest is OFF or base + suggest context
     */
    _getCatalogContext() {
        if (this.state.suggestToggle.isOn === false) {
            return this._baseContext; // removes suggest context
        }
        const [start, limit] = this._getMonthlyDemandRange(this.state.basedOn);
        return {
            ...this._baseContext,
            warehouse_id: this.props.context.warehouse_id,
            monthly_demand_start: toServerDatetime(start),
            monthly_demand_limit: toServerDatetime(limit),
            suggest_based_on: this.state.basedOn,
            suggest_days: this.state.numberOfDays,
            suggest_percent: this.state.percentFactor,
        };
    }

    /** False if PO is not draft, otherwise loads last toggle state from local storage (defaults to false)  */
    _loadSuggestToggleState() {
        const local_state = JSON.parse(localStorage.getItem("purchase_stock.suggest_toggle_state"));
        if (local_state?.isOn !== undefined && this.props.context.po_state == "draft") {
            return local_state;
        }
        return { isOn: false };
    }

    /** Transform a string to its equivalent date range using hardcoded rules */
    _getMonthlyDemandRange(basedOn) {
        const now = DateTime.now();
        let startDate = now;
        let limitDate = now;

        if (!basedOn || basedOn === "actual_demand" || basedOn === "30_days") {
            startDate = now.minus({ days: 30 });
        } else if (basedOn === "one_week") {
            startDate = now.minus({ weeks: 1 });
        } else if (basedOn === "three_months") {
            startDate = now.minus({ months: 3 });
        } else if (basedOn === "one_year") {
            startDate = now.minus({ years: 1 });
        } else {
            startDate = DateTime.local(now.year - 1, now.month, now.day);

            if (basedOn === "last_year_m_plus_1") {
                startDate = startDate.plus({ months: 1 });
            } else if (basedOn === "last_year_m_plus_2") {
                startDate = startDate.plus({ months: 2 });
            }

            if (basedOn === "last_year_quarter") {
                limitDate = startDate.plus({ months: 3 });
            } else {
                limitDate = startDate.plus({ months: 1 });
            }
        }

        return [startDate, limitDate];
    }
}
