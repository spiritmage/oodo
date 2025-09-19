/** @odoo-module **/

import wTourUtils from "@website/js/tours/tour_utils";

wTourUtils.registerWebsitePreviewTour("undo_redo_header_oriented_issues_tour", {
    test: true,
    url: "/",
    edition: true,
}, () => [
    // --- Drop multiple snippets ---
    wTourUtils.dragNDrop({ id: "s_media_list", name: "Media List" }),
    { trigger: "iframe #wrapwrap .s_media_list", run() {} },

    wTourUtils.dragNDrop({ id: "s_three_columns", name: "Columns" }),
    { trigger: "iframe #wrapwrap .s_three_columns", run() {} },

    wTourUtils.dragNDrop({ id: "s_banner", name: "Banner" }),
    { trigger: "iframe #wrapwrap .s_banner", run() {} },

    wTourUtils.dragNDrop({ id: "s_text_image", name: "Text - Image" }),
    { trigger: "iframe #wrapwrap .s_text_image", run() {} },

    // --- Scroll to header ---
    {
        trigger: "iframe #wrapwrap",
        content: "Scroll to the header",
        run() {
            this.$anchor[0].scrollTo({ top: 0, left: 0 });
        },
    },

    // --- Add Badge snippet into header ---
    {
        trigger: `#oe_snippets .oe_snippet[name="Badge"] .oe_snippet_thumbnail:not(.o_we_already_dragging)`,
        content: "Drag the Badge building block and drop it at the bottom of the page header.",
        run: "drag_and_drop_native iframe #wrapwrap > header .navbar",
    },
    { trigger: ".oe_snippet_thumbnail:not(.o_we_already_dragging)", run() {} },

    // --- Undo twice ---
    wTourUtils.clickOnElement("Undo Button", ".fa-undo"),
    { trigger: "iframe #wrapwrap > header :not(.s_badge)", run() {} },
    wTourUtils.clickOnElement("Undo Button", ".fa-undo"),
    { trigger: "iframe #wrapwrap :not(.s_text_image)", run() {} },

    {
        content: "Check that badge is removed after 2 undos.",
        trigger: "iframe header .navbar",
        run() {
            const navbars = this.$anchor[0].querySelectorAll(".navbar-nav");
            const badge = navbars.length > 1 ? navbars[1].querySelector(".s_badge") : null;
            if (badge) {
                throw new Error("Badge should NOT be present after 2 undos.");
            }
        },
    },

    // --- Undo two more (total 4) ---
    wTourUtils.clickOnElement("Undo Button", ".fa-undo"),
    { trigger: "iframe #wrapwrap :not(.s_banner)", run() {} },
    wTourUtils.clickOnElement("Undo Button", ".fa-undo"),
    { trigger: "iframe #wrapwrap :not(.s_three_columns)", run() {} },

    {
        content: "Check that badge is still removed after 4 undos.",
        trigger: "iframe header .navbar",
        run() {
            const navbars = this.$anchor[0].querySelectorAll(".navbar-nav");
            const badge = navbars.length > 1 ? navbars[1].querySelector(".s_badge") : null;
            if (badge) {
                throw new Error("Badge should NOT be present after 4 undos.");
            }
        },
    },

    // --- Redo steps ---
    wTourUtils.clickOnElement("Redo Button", ".fa-repeat"),
    { trigger: "iframe #wrapwrap .s_three_columns", run() {} },
    wTourUtils.clickOnElement("Redo Button", ".fa-repeat"),
    { trigger: "iframe #wrapwrap .s_banner", run() {} },
    wTourUtils.clickOnElement("Redo Button", ".fa-repeat"),
    { trigger: "iframe #wrapwrap .s_text_image", run() {} },

    {
        content: "Check that Contact Us button is not duplicated after 3 redos.",
        trigger: "iframe header .navbar",
        run() {
            const navbars = this.$anchor[0].querySelectorAll(".navbar-nav");
            const contactBtns = navbars.length > 1
                ? navbars[1].querySelectorAll(".btn.btn-primary.btn_cta")
                : [];
            if (contactBtns.length !== 1) {
                throw new Error(`Expected exactly 1 Contact Us button, but found ${contactBtns.length}.`);
            }
        },
    },

    wTourUtils.clickOnElement("Redo Button", ".fa-repeat"),
    { trigger: "iframe #wrapwrap > header .s_badge", run() {} },
]);
