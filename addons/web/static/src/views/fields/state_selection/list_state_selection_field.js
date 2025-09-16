import { registry } from "@web/core/registry";
import { stateSelectionField, StateSelectionField } from "./state_selection_field";

export class ListStateSelectionField extends StateSelectionField {
    static template = "web.ListStateSelectionField";
    static components = {
        ...StateSelectionField.components,
    };
    static props = {
        ...StateSelectionField.props,
    };
    static defaultProps = {
        ...StateSelectionField.defaultProps,
    };
}

export const listStateSelectionField = {
    ...stateSelectionField,
    component: ListStateSelectionField,
};

registry.category("fields").add("list.state_selection", listStateSelectionField);
