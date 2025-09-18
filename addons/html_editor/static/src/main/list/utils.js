import { unwrapContents } from "@html_editor/utils/dom";
import { getFontSizeOrClass } from "@html_editor/utils/formatting";

export function createList(document, mode) {
    const node = document.createElement(mode === "OL" ? "OL" : "UL");
    if (mode === "CL") {
        node.classList.add("o_checklist");
    }
    return node;
}

// @todo @phoenix Change this API (and implementation), as all use cases seem to
// create a list with a single LI
export function insertListAfter(document, afterNode, mode, content = []) {
    const list = createList(document, mode);
    afterNode.after(list);
    list.append(
        ...content.map((c) => {
            const li = document.createElement("LI");
            if (c[0]?.nodeType === Node.ELEMENT_NODE) {
                let fontSizeStyle;
                const unwrapAndUpdateContent = (node, currentContent) => {
                    if (currentContent[0] === node) {
                        return unwrapContents(node);
                    }
                    unwrapContents(node);
                    return currentContent;
                };
                const fontElements = c[0].matches("font") ? [c[0]] : c[0].querySelectorAll("font");
                const spanElements = c[0].matches("span") ? [c[0]] : c[0].querySelectorAll("span");

                if (fontElements.length === 1 && fontElements[0].style.color) {
                    li.style.color = fontElements[0].style.color;
                    c = unwrapAndUpdateContent(fontElements[0], c);
                }
                if (
                    spanElements.length === 1 &&
                    (fontSizeStyle = getFontSizeOrClass(spanElements[0]))
                ) {
                    if (fontSizeStyle.type === "font-size") {
                        li.style.fontSize = fontSizeStyle.value;
                    } else if (fontSizeStyle.type === "class") {
                        li.classList.add(fontSizeStyle.value);
                    }
                    li.style.listStylePosition = "inside";
                    c = unwrapAndUpdateContent(spanElements[0], c);
                }
            }
            li.append(...[].concat(c));
            return li;
        })
    );
    return list;
}

/* Returns true if the two lists are of the same type among:
 * - OL
 * - regular UL
 * - checklist (ul.o_checklist)
 * - container for nested lists (li.oe-nested)
 */
export function compareListTypes(a, b) {
    if (!a || !b || a.tagName !== b.tagName) {
        return false;
    }
    if (a.classList.contains("o_checklist") !== b.classList.contains("o_checklist")) {
        return false;
    }
    if (a.tagName === "LI") {
        if (a.classList.contains("oe-nested") !== b.classList.contains("oe-nested")) {
            return false;
        }
        return compareListTypes(a.firstElementChild, b.firstElementChild);
    }
    return true;
}

export function isListItem(node) {
    return node.nodeName === "LI" && !node.classList.contains("nav-item");
}
