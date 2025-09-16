import { stepUtils } from "@web_tour/tour_utils";
import { registerWebsitePreviewTour } from "@website/js/tours/tour_utils";

function fillSelectMenu(fieldName, search) {
    return [
        {
            content: `Select field name ${fieldName}`,
            trigger: `.o_field_widget[name=${fieldName}] input`,
            run: `edit ${search}`,
        },
        {
            trigger: `ul.ui-autocomplete > li > a:contains("${search}")`,
            run: "click",
        },
    ];
}

// function fillSelectMenu(fieldName, search) {
//     return [
//         {
//             content: "Add page title",
//             trigger: `div[name=${fieldName}] div.o_field_many2one_selection input`,
//             run: `edit ${search}`,
//         },
//         {
//             content: "Click on create button",
//             trigger: `a[id='${inputID}_0_0']`,
//             run: "click",
//         },
//         ...stepUtils.editSelectMenuInput(`.o_website_links_utm_forms div#${inputID} .o_select_menu_input`, search),
//         {
//             content: "Select found selectMenu item",
//             trigger: `.o_popover .o_select_menu_item:contains("${search}")`,
//             run: "click",
//         },
//         {
//             content: "Check that selectMenu is properly filled",
//             trigger: `#${inputID} .o_select_menu_toggler:value('${search}')`,
//         },
//     ];
// }

function ClickOnMenus() {
    return [
        {
            content: "Click on the reporting menu",
            trigger: "button[data-menu-xmlid='website.menu_reporting']",
            run: "click",
        },
        {
            content: "Click on the Tracked links menu",
            trigger: "a[data-menu-xmlid='website_links.menu_tracked_links_view_menu']",
            run: "click",
        },
        {
            content: "Click on cell to open chart",
            trigger: "tr td.o_data_cell.o_field_cell",
            run: "click",
        },
    ];
}

const campaignValue = 'Super Specific Campaign';
const mediumValue = 'Super Specific Medium';
const sourceValue = 'Super Specific Source';

registerWebsitePreviewTour("website_links_tour", {
        url: "/",
    },
    () => [
        // 1. Create a tracked URL
        {
            content: "Wait for page",
            trigger: 'button[data-menu-xmlid="website.menu_site"]',
        },
        {
            content: "Click on the site menu",
            trigger: "button[data-menu-xmlid='website.menu_site']",
            run: "click",
        },
        {
            content: "Click on the link_tracker menu",
            trigger: "a[data-menu-xmlid='website_links.menu_link_tracker']",
            run: "click",
        },
        {
            content: "Add page title",
            trigger: "div.o_field_widget[name='title'] .o_input",
            run: "edit Test",
        },
        {
            content: "Add page label",
            trigger: "div.o_field_widget[name='label'] .o_input",
            run: "edit Test label",
        },
        // First try to create a new UTM campaign from the UI
        ...fillSelectMenu("campaign_id", "Some new campaign"),
        {
            content: "Add page URL",
            trigger: "div.o_field_widget[name='url'] .o_input",
            run: function () {
                const url = window.location.host + "/contactus";
                document.querySelector("div.o_field_widget[name='url'] .o_input").value = url;
            },
        },
        ...fillSelectMenu("campaign_id", campaignValue),
        ...fillSelectMenu("medium_id", mediumValue),
        ...fillSelectMenu("source_id", sourceValue),
        {
            content: "Click on the 'Create & Copy' button",
            trigger: "button.o_form_button_save",
            run: "click",
        },
        ...ClickOnMenus(),
        // 2. Visit it
        {
            content: "Check that link was created and visit it",
            trigger: ".o_website_links_chart .o_website_links_short_url:contains('/r/')",
            run() {
                window.location.href = document.querySelector(
                    "div.o_website_links_chart .o_website_links_short_url"
                ).textContent;
            },
            expectUnloadPage: true,
        },
        {
            content: "Check that we landed on correct page with correct query strings",
            trigger: ".s_title h1:contains(/^Contact us$/)",
            run: function () {
                const enc = (c) => encodeURIComponent(c).replace(/%20/g, "+");
                const expectedUrl = `/contactus?utm_campaign=${enc(campaignValue)}&utm_source=${enc(
                    sourceValue
                )}&utm_medium=${enc(mediumValue)}`;
                if (window.location.pathname + window.location.search !== expectedUrl) {
                    console.error("The link was not correctly created. " + window.location.search);
                }
                window.location.href = "/odoo/website";
            },
            expectUnloadPage: true,
        },
        // 3. Check that counter got incremented and charts are correctly displayed
        ...ClickOnMenus(),
        {
            trigger: '.website_links_click_chart .title:contains("1 clicks")',
        },
        {
            content: "check click number and ensure graphs are initialized",
            trigger: 'canvas',
        },
        {
            content: "click on Last Month tab",
            trigger: '.o_website_links_chart .graph-tabs a:contains("Last Month")',
            run: "click",
        },
        {
            content: "ensure tab is correctly resized",
            trigger: '#last_month_charts #last_month_clicks_chart',
            run: function () {
                var width = document
                    .querySelector("#last_month_charts #last_month_clicks_chart")
                    .getBoundingClientRect().width;
                if (width < 50) {
                    console.error("The graphs are probably not resized on tab change.");
                }
            },
        },
    ]
);
