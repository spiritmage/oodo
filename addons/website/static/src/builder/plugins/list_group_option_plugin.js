import { BuilderAction } from "@html_builder/core/builder_action";
import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";

class ListGroupOptionPlugin extends Plugin {
    static id = "listGroupOptionPlugin";
    static dependencies = [
        "selection",
    ]
    resources = {
        builder_options: {
            template: "website.ListGroupOption",
            selector: ".s_list_group",
        },
        so_content_addition_selector: [".s_list_group"],
        builder_actions: {
            SetListIconAction,
            ReplaceListIconAction,
        },
        after_split_element_handlers: this.afterSplitElement.bind(this),
    };

    afterSplitElement({ secondPart }) {
        const listGroup = secondPart.closest?.(".s_list_group");
        if (listGroup && secondPart.tagName === "LI") {
            const liEl = secondPart;
            if (liEl.querySelector(".list-icon")) {
                const myNode = this.document.createTextNode("\u200B");
                const iconEl = liEl.querySelector("i");
                iconEl.after(myNode);
                setTimeout(() => {
                    this.dependencies.selection.setSelection({
                        anchorNode: myNode,
                        anchorOffset: myNode.length,
                    });
                }, 0);
                return;
            }
            const icon = listGroup.dataset.icon || "fa-check";

            [...liEl.childNodes].forEach((node) => {
                // Clean up nbsp and zero-width space at the beginning of li
                if (node.nodeType === Node.TEXT_NODE && !node.textContent.replace(/\u200B/g, '').trim()) {
                    node.remove();
                }
            });
            liEl.querySelectorAll("p:empty").forEach((p) => p.remove());
            const firstIcon = listGroup.querySelector(".list-icon");
            const iconEl = document.createElement("i");
            if (firstIcon) {
                iconEl.className = firstIcon.className;
                iconEl.setAttribute("style", firstIcon.getAttribute("style") || "");
            } else {
                iconEl.className = `fa ${icon} list-icon`;
            }
            iconEl.setAttribute("contenteditable", "false");

            // if first child is a non-empty <p>, put icon inside it; else prepend to <li>
            if(liEl.firstElementChild?.tagName === "P" && liEl.textContent.trim().length > 0) {
                liEl.firstChild.prepend(iconEl);
            } else {
                liEl.prepend(iconEl);
            }

            const myNode = this.document.createTextNode("\u200B");
            iconEl.after(myNode);
            // place cursor after zero-width space (right after the icon)
            setTimeout(() => {
                this.dependencies.selection.setSelection({
                    anchorNode: myNode,
                    anchorOffset: myNode.length,
                });
            }, 0);
        }
    }
}

export class SetListIconAction extends BuilderAction {
    static id = "setListIcon";

    apply({ editingElement, params: { mainParam: icon } }) {
        const listGroup = editingElement.closest(".s_list_group");
        const iconEls = listGroup.querySelectorAll(".list-icon");
        iconEls.forEach((iconEl) => {
            iconEl.classList.forEach((cls) => {
                if (cls.startsWith("fa-")) {
                    iconEl.classList.remove(cls);
                }
            });
            iconEl.classList.add(icon);
        });
    }

    isApplied({ editingElement, params: { mainParam: icon } }) {
        return [...editingElement.querySelector("i").classList].find(c => c.startsWith("fa-")) === icon;
    }
}

export class ReplaceListIconAction extends BuilderAction {
    static id = "replaceListIcon";
    static dependencies = ["media"];

    async load({ editingElement }) {
        return new Promise((resolve) => {
            const mediaDialogParams = {
                visibleTabs: ["ICONS"],
                save: (icon) => {
                    resolve(icon);
                },
            };
            const onClose = this.dependencies.media.openMediaDialog(
                mediaDialogParams,
                this.editable
            );
            onClose.then(resolve);
        });
    }

    apply({ editingElement, loadResult: savedIconEl }) {
        const icon = [...savedIconEl.classList].find(
            (cls) => cls.startsWith("fa-")
        );
        const listGroup = editingElement.closest(".s_list_group");
        const iconEls = listGroup.querySelectorAll(".list-icon");
        iconEls.forEach((iconEl) => {
            iconEl.classList.forEach((cls) => {
                if (cls.startsWith("fa-")) {
                    iconEl.classList.remove(cls);
                }
            });
            if(icon) {
                iconEl.classList.add(icon);
            }
        });
    }

}

registry.category("website-plugins").add(ListGroupOptionPlugin.id, ListGroupOptionPlugin);
