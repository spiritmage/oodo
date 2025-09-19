import {
    insertSnippet,
    registerWebsitePreviewTour,
    clickOnSave,
    goBackToBlocks,
    clickToolbarButton,
} from "@website/js/tours/tour_utils";
import { browser } from "@web/core/browser/browser";

registerWebsitePreviewTour(
    "anchor_on_accordion_item",
    {
        edition: true,
        url: "/",
    },
    () => [
        ...insertSnippet({
            id: "s_accordion",
            name: "Accordion",
        }),
        {
            content: "Click the first accordion item to select it",
            trigger: ":iframe .s_accordion .accordion-item:first-child",
            run: "click",
        },
        {
            content: "Click to create anchor on this accordion item",
            trigger: "[data-container-title='Accordion Item'] .oe_snippet_anchor",
            async run(helpers) {
                // Patch and ignore write on clipboard in tour as we don't have permissions
                const oldWriteText = browser.navigator.clipboard.writeText;
                browser.navigator.clipboard.writeText = () => {
                    console.info("Copy in clipboard ignored!");
                };
                await helpers.click();
                // Restore the writeText after a short delay to avoid reverting it
                // before the plugin function has been completed
                await new Promise((resolve) => setTimeout(resolve, 100));
                browser.navigator.clipboard.writeText = oldWriteText;
            },
        },
        {
            content: "Check the copied url from the notification toast",
            trigger: ".o_notification_manager .o_notification_content",
            run() {
                const { textContent } = this.anchor;
                const url = textContent.substring(textContent.indexOf("/"));

                // The url should not target the client action
                if (url.startsWith("/@")) {
                    console.error("The anchor option should target the frontend");
                }

                const iframeDocument = document.querySelector(
                    ".o_iframe_container iframe"
                ).contentDocument;
                const snippetId = iframeDocument.querySelector(
                    ".s_accordion .accordion-item:first-child"
                ).id;
                if (!url || url.indexOf(snippetId) < 0) {
                    console.error("The anchor option does not target the correct snippet.");
                }
            },
        },
        goBackToBlocks(),
        ...insertSnippet({
            id: "s_text_block",
            name: "Text",
            groupName: "Text",
        }),
        {
            content: "Click inside the first paragraph of text block",
            trigger: ":iframe .s_text_block .container p:first-child",
            run: "editor Paragraph",
        },
        ...clickToolbarButton("Paragraph", "#wrap .s_text_block p", "Add a link", false),
        {
            content: "Type the link URL /1234",
            trigger: ".o-we-linkpopover .o_we_href_input_link",
            run: "edit /#What-services-does-your-company-offer-%3F",
        },
        {
            content: "Apply the link",
            trigger: ".o-we-linkpopover .o_we_apply_link",
            run: "click",
        },
        {
            content: "Remove paragraph selection",
            trigger: ":iframe body",
            async run() {
                const el = this.anchor;
                const sel = el.ownerDocument.getSelection();
                sel.removeAllRanges();
            },
        },
        ...clickOnSave(),
        {
            content: "Click the newly created link in text block",
            trigger:
                ':iframe .s_text_block .container p:first-child a[href="/#What-services-does-your-company-offer-%3F"]',
            run: "click",
        },
        {
            content: "Check that the accordion item's icon is pointing down",
            trigger:
                ":iframe .s_accordion .accordion-item:first-child .accordion-header:not(.collapsed)",
        },
        {
            content: "Check that the accordion item's content is visible",
            trigger: ":iframe .s_accordion .accordion-item:first-child .accordion-collapse.show",
        },
    ]
);

registerWebsitePreviewTour(
    "check_anchor_on_accordion",
    {
        edition: true,
        url: "/#What-services-does-your-company-offer-%3F",
    },
    () => [
        {
            content: "Check that the accordion item's icon is pointing down",
            trigger:
                ":iframe .s_accordion .accordion-item:first-child .accordion-header:not(.collapsed)",
        },
        {
            content: "Check that the accordion item's content is visible",
            trigger: ":iframe .s_accordion .accordion-item:first-child .accordion-collapse.show",
        },
    ]
);
