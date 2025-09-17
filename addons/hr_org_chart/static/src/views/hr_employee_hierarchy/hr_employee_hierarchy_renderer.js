import { Avatar } from "@mail/views/web/fields/avatar/avatar";
import { onWillStart } from "@odoo/owl";
import { useService } from "@web/core/utils/hooks";

import { HierarchyRenderer } from "@web_hierarchy/hierarchy_renderer";
import { HrEmployeeHierarchyCard } from "./hr_employee_hierarchy_card";
import { orderByToString } from "@web/search/utils/order_by";

export class HrEmployeeHierarchyRenderer extends HierarchyRenderer {
    static template = "hr_org_chart.HrEmployeeHierarchyRenderer";
    static components = {
        ...HierarchyRenderer.components,
        HierarchyCard: HrEmployeeHierarchyCard,
        Avatar,
    };

    setup() {
        super.setup();
        this.action = useService("action");

        onWillStart(async () => {
            const { model } = this.props;

            const {
                resModel,
                parentFieldName,
                orm,
                config: { context, orderBy },
            } = model;

            const order = orderByToString(orderBy);

            this.employeesInCycleIds = await orm.call(
                resModel,
                "cycles_in_hierarchy_read",
                [{}, parentFieldName, order],
                { context }
            );
        });
    }

    _displayInCycleEmployees() {
        const { model } = this.props;
        const resModel = model.resModel;
        const employeeIds = this.employeesInCycleIds.map((emp) => emp.id);

        this.action.doAction({
            type: "ir.actions.act_window",
            res_model: resModel,
            domain: [["id", "in", employeeIds]],
            views: [
                [false, "list"],
                [false, "form"],
            ],
            target: "current",
        });
    }
}
