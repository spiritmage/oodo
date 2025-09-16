import { Plugin } from "@html_editor/plugin";
import { fillEmpty } from "@html_editor/utils/dom";
import { isEmpty, isNotEditableNode } from "@html_editor/utils/dom_info";
import { closestElement } from "@html_editor/utils/dom_traversal";
import { withSequence } from "@html_editor/utils/resource";

const blinkerClass = "o-horizontal-carret";
const placeholderAttribute = "data-selection-placeholder";
const placeholderSelector = `[${placeholderAttribute}]`;

export class SelectionPlaceholderPlugin extends Plugin {
    static id = "selectionPlaceholder";
    static dependencies = ["baseContainer", "history", "selection"];
    resources = {
        external_history_step_handlers: this.updatePlaceholders.bind(this),
        normalize_handlers: this.updatePlaceholders.bind(this),
        step_added_handlers: this.updatePlaceholders.bind(this),
        selectionchange_handlers: (selectionData) => this.onSelectionChange(selectionData),
        clean_for_save_handlers: withSequence(0, ({ root }) => {
            for (const placeholder of root.querySelectorAll(placeholderSelector)) {
                placeholder.remove();
            }
        }),
        split_element_block_overrides: ({ blockToSplit }) => {
            if (blockToSplit.hasAttribute(placeholderAttribute)) {
                this.persistPlaceholder(blockToSplit);
                return true;
            }
        },
        is_selection_blocker_predicates: isNotEditableNode,
        power_buttons_visibility_predicates: ({ anchorNode }) =>
            !closestElement(anchorNode, placeholderSelector),
        move_node_blacklist_selectors: placeholderSelector,
        system_classes: blinkerClass,
    };

    /**
     * Update all placeholders and blinker classes so they are present
     * everywhere we need them, and absent wherever they are not useful.
     */
    updatePlaceholders() {
        // 1. Persist placeholders.
        for (const placeholder of this.editable.querySelectorAll(placeholderSelector)) {
            if (
                !isEmpty(placeholder) ||
                (!placeholder.previousSibling && !placeholder.nextSibling)
            ) {
                this.persistPlaceholder(placeholder);
            }
        }
        // 2. Remove illegitimate placeholders.
        for (const placeholder of this.editable.querySelectorAll(placeholderSelector)) {
            const siblings = [placeholder.previousSibling, placeholder.nextSibling];
            if (!siblings.every((sibling) => !sibling || this.isSelectionBlocker(sibling))) {
                placeholder.remove();
            }
        }
        // 3. Add placeholders before and after every blocker where necessary.
        for (const blocker of [...this.editable.children].filter(
            this.isSelectionBlocker.bind(this)
        )) {
            for (const side of ["before", "after"]) {
                const sibling = side === "before" ? blocker.previousSibling : blocker.nextSibling;
                if (!sibling || this.isSelectionBlocker(sibling)) {
                    const placeholder = this.dependencies.baseContainer.createBaseContainer();
                    fillEmpty(placeholder);
                    if (this.config.useSelectionPlaceholders) {
                        placeholder.setAttribute(placeholderAttribute, "");
                    }
                    blocker[side](placeholder);
                }
            }
        }
        // 4. Reset blinker classes.
        this.resetBlinkerClasses();
    }

    /**
     * Turn a selection placeholder into a real block.
     *
     * @param {Element} placeholder
     */
    persistPlaceholder(placeholder) {
        placeholder.removeAttribute(placeholderAttribute);
        if (placeholder.className === blinkerClass) {
            placeholder.removeAttribute("class");
        } else {
            placeholder.classList.remove(blinkerClass);
        }
    }

    /**
     * Return true if the given node is a selection blocker, false otherwise. A
     * selection blocker is a node that can't be at the edge or the editor or
     * following another selection blocker, lest the selection cannot get past
     * it. Working around that problem is the purpose of this plugin.
     *
     * @param {Node} node
     * @returns {Boolean}
     */
    isSelectionBlocker(node) {
        return (
            !node.hasAttribute?.(placeholderAttribute) &&
            this.getResource("is_selection_blocker_predicates").some((p) => p(node))
        );
    }

    /**
     * Remove any irrelevant blinker class (horizontal carret) and make sure
     * there is one on the placeholder in collapsed selection, if any.
     *
     * @param {import("@html_editor/core/selection_plugin").EditorSelection} selection
     */
    resetBlinkerClasses(selection = this.dependencies.selection.getEditableSelection()) {
        const anchorPlaceholder =
            selection.isCollapsed && closestElement(selection.anchorNode, placeholderSelector);
        if (anchorPlaceholder) {
            anchorPlaceholder.classList.add(blinkerClass);
        }
        for (const blinker of this.editable.querySelectorAll(`.${blinkerClass}`)) {
            if (blinker !== anchorPlaceholder) {
                if (blinker.className === blinkerClass) {
                    blinker.removeAttribute("class");
                } else {
                    blinker.classList.remove(blinkerClass);
                }
            }
        }
    }

    /**
     * Update the placeholders' states in function of the selection, by
     * potentially persisting one, and by reseting the blinker classes.
     *
     * @param {import("@html_editor/core/selection_plugin").SelectionData} selectionData
     */
    onSelectionChange(selectionData) {
        const selection = selectionData.editableSelection;
        this.resetBlinkerClasses(selection);
        if (selection.isCollapsed) {
            const anchor = closestElement(selection.anchorNode);
            if (anchor?.hasAttribute(placeholderAttribute) && !anchor.nextSibling) {
                // If it's at the bottom of the document, just persist immediately.
                this.persistPlaceholder(anchor);
                this.dependencies.history.addStep();
            }
        }
    }
}
