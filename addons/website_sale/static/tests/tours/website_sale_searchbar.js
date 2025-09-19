// import { registry } from "@web/core/registry";
import {
    changeOption,
    clickOnElement,
    insertSnippet,
    registerWebsitePreviewTour,
} from "@website/js/tours/tour_utils";

registerWebsitePreviewTour(
    "test_searchbar_search_functionality",
    {
        url: "/",
        edition: true,
    },
    () => [
        ...insertSnippet({
            id: "s_searchbar_input",
            name: "Search",
        }),
        clickOnElement("Searchbar", ":iframe .s_searchbar_input[data-snippet='s_searchbar_input']"),
        changeOption("Search", "[id='template_opt']"),
        {
            trigger: "[data-action-value='website.s_searchbar.autocomplete_second']",
            run: "hover",
        },
        {
            trigger: ":iframe input[data-template-id='website.s_searchbar.autocomplete_second']",
        },
    ]
);
