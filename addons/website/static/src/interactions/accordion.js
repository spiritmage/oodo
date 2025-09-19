import { registry } from "@web/core/registry";
import { Interaction } from "@web/public/interaction";

export class Accordion extends Interaction {
    static selector = ".s_accordion";

    setup() {
        // Run once on page load
        this.expandFromHash();

        // Expand on hash change
        window.addEventListener("hashchange", () => this.expandFromHash());

        // Expand when clicking links targeting accordion items
        window.addEventListener("click", (ev) => {
            const link = ev.target.closest("a[href^='#'], a[href^='/#']");
            if (link) {
                const href = link.getAttribute("href");
                const hashIndex = href.indexOf("#");
                if (hashIndex !== -1) {
                    // remove everything before '#'
                    const targetId = href.slice(hashIndex + 1);
                    this.expandFromId(targetId);
                }
            }
        });
    }

    expandFromHash() {
        if (location.hash) {
            this.expandFromId(location.hash.slice(1));
        }
    }

    expandFromId(elementId) {
        if (!elementId) {
            return;
        }
        const accordionElement = document.getElementById(elementId);
        if (!accordionElement) {
            return;
        }

        const header = accordionElement.querySelector(".accordion-header");
        const collapse = accordionElement.querySelector(".accordion-collapse");

        if (header && collapse) {
            header.classList.remove("collapsed");
            collapse.classList.add("show");
        }
    }
}

registry.category("public.interactions").add("website.accordion", Accordion);
