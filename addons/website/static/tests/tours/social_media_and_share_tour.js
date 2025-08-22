import { changeOptionInPopover, insertSnippet, registerWebsitePreviewTour } from "@website/js/tours/tour_utils";

function checkOptionAction(snippetName, optionGroup, optionValue, verifyContent, verifySelector) {
    return [
        ...changeOptionInPopover(snippetName, optionGroup, optionValue),
        {
            content: verifyContent,
            trigger: verifySelector,
        },
    ];
}

function getSnippetTests(snippetId, snippetName) {
    const selector = `:iframe footer .${snippetId}`;
    return [
        ...insertSnippet({
            id: snippetId,
            name: snippetName,
        }),
        {
            content: `Click inside the dropped ${snippetName} snippet to load its options`,
            trigger: `${selector} i:first-child`,
            run: "click",
        },
        {
            content: `Ensure forbidden Icon options are not present for ${snippetName}`,
            trigger: "[data-container-title='Icon']",
            run() {
                const container = this.anchor;
                const forbidden = ["Size", "Style", "Border", "Alignment", "Padding", "Animation"];
                forbidden.forEach(label => {
                    if (container.querySelector(`[data-label='${label}']`)) {
                        throw new Error(`Option '${label}' should not be present under Icon for ${snippetName} snippet`);
                    }
                });
            },
        },
        {
            content: `Ensure ${snippetName} container has Animation and Background Color`,
            trigger: `[data-container-title='${snippetName}']`,
            run() {
                const container = this.anchor;
                const required = ["Animation", "Background Color"];
                required.forEach(label => {
                    if (!container.querySelector(`[data-label='${label}']`)) {
                        throw new Error(`Option '${label}' should be present under ${snippetName} container`);
                    }
                });
            },
        },
        {
            content: `Verify link style is set to 'never' for ${snippetName}`,
            trigger: `${selector}[data-icon-underline="never"]`,
        },
        ...checkOptionAction(
            snippetName,
            "Link Style",
            "Underline On Hover",
            `Verify link style is set to 'hover' for ${snippetName}`,
            `${selector}[data-icon-underline="hover"]`
        ),
        ...checkOptionAction(snippetName, "Link Style", "Always Underline", `Verify link style is set to 'always' for ${snippetName}`, `${selector}[data-icon-underline="always"]`),
        ...checkOptionAction(snippetName, "Size", "Small", `Verify fa-sm is applied on ${snippetName} icon`, `${selector} i:first-child.small_icon`),
        ...checkOptionAction(snippetName, "Size", "Medium", `Verify medium size is applied on ${snippetName} icon`, `${selector} i:first-child`),
        ...checkOptionAction(snippetName, "Size", "Large", `Verify fa-2x is applied on ${snippetName} icon`, `${selector} i:first-child.fa-2x`),
        ...checkOptionAction(snippetName, "Size", "Huge", `Verify fa-3x is applied on ${snippetName} icon`, `${selector} i:first-child.fa-3x`),
        {
            content: `Disable original icon color for ${snippetName}`,
            trigger: `[data-container-title='${snippetName}'] [data-label='Color'] input`,
            run: "click",
        },
        {
            content: `Ensure icons inherit text color of ${snippetName} container`,
            trigger: `${selector} i:first-child`,
            run() {
                const icon = this.anchor;
                const container = icon.closest(`.${snippetId}`);
                const containerColor = getComputedStyle(container).color;
                const iconColor = getComputedStyle(icon).color;
                if (iconColor !== containerColor) {
                    throw new Error(`Expected icon color to inherit container text color (${containerColor}), but got ${iconColor} for ${snippetName}`);
                }
            },
        },
        {
            content: `Reopen Blocks tab before inserting the next snippet`,
            trigger: "[data-name='blocks']",
            run: "click",
        }
    ];
}

registerWebsitePreviewTour("social_media_and_share_snippet", { edition: true, url: "/" }, () => {
    const snippets = [
        { id: "s_social_media", name: "Social Media" },
        { id: "s_share", name: "Share" },
    ];
    return snippets.flatMap(snippet => getSnippetTests(snippet.id, snippet.name));
});
