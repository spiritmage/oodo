import { BaseOptionComponent } from "@html_builder/core/utils";
import { BaseVisibilityOption } from "./base_visibility_option";

export class TopMenuVisibilityOption extends BaseOptionComponent {
    static template = "website.TopMenuVisibilityOption";
    static components = {
        BaseVisibilityOption,
    };
    static props = {
        doesPageOptionExist: Function,
    };
}
