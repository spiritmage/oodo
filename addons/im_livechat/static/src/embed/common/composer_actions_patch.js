import { composerActionsRegistry } from "@mail/core/common/composer_actions";
import { patch } from "@web/core/utils/patch";

patch(composerActionsRegistry.get("add-emoji"), {
    disabledCondition: ({ owner }) => {
        if (owner.thread) {
            return owner.thread.composerDisabled;
        }
        return false;
    },
});
