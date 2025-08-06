import { expect, test } from "@odoo/hoot";
import { queryOne, manuallyDispatchProgrammaticEvent, animationFrame, dblclick } from "@odoo/hoot-dom";
import { defineWebsiteModels, setupWebsiteBuilderWithSnippet } from "../../builder/website_helpers";
import { setSelection } from "@html_editor/../tests/_helpers/selection";
import { contains } from "@web/../tests/web_test_helpers";

defineWebsiteModels();

function applyStyles() {
    const iconEl = queryOne(":iframe .s_list_group li:last-child i");
    iconEl.style.width = "16px";
    iconEl.style.height = "16px";
    iconEl.style.display = "inline-block";
    return iconEl;
}

test("Insert List Group snippet", async () => {
    await setupWebsiteBuilderWithSnippet("s_list_group");
    expect(":iframe .s_list_group").toHaveCount(1);
    expect(":iframe .s_list_group li").toHaveCount(3);
})

test("On press Enter and type should create a new list item", async () => {
    const  {getEditor } = await setupWebsiteBuilderWithSnippet("s_list_group");
    const editor = getEditor();
    const li = queryOne(":iframe .s_list_group li:last-child");
    setSelection({
        anchorNode: li,
        anchorOffset: li.childNodes.length,
    });
    await manuallyDispatchProgrammaticEvent(editor.editable, "beforeinput", { inputType: "insertParagraph" });
    expect(":iframe .s_list_group li").toHaveCount(4);
})

test("Double click on icon of snippet to replace it with home icon", async () => {
    await setupWebsiteBuilderWithSnippet("s_list_group");
    await contains(":iframe .s_list_group").click();
    applyStyles();
    await dblclick(":iframe .s_list_group li:last-child i");
    await contains(".font-icons-icon.fa-home").click();
    await animationFrame();
    debugger;
    expect(":iframe .s_list_group li .fa-home").toHaveCount(1);
})