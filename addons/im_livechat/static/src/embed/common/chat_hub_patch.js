import { LivechatButton } from "@im_livechat/embed/common/livechat_button";
import { ChatHub } from "@mail/core/common/chat_hub";
import { useExternalListener } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";

ChatHub.components = { ...ChatHub.components, LivechatButton };

patch(ChatHub.prototype, {
    setup() {
        super.setup(...arguments);
        // TODO: will move this to bridge module
        const whatsAppSnippet = document.querySelector(".s_whatsapp_container");
        this._isWhatsAppActive = !!whatsAppSnippet;
        if (whatsAppSnippet && !this._bubbleShifted) {
            this.position.bottom = `${whatsAppSnippet.getBoundingClientRect().height + 20}px`;
            this._bubbleShifted = true;
        }
        useExternalListener(document, "scroll", this._onScroll);
    },
    _onScroll(ev) {
        if (this.position.dragged || this._isWhatsAppActive) {
            return;
        }
        const container = document.querySelector("html");
        this.position.bottom =
            container.scrollHeight - container.scrollTop === container.clientHeight
                ? `${this.chatHub.BUBBLE_OUTER * 5}px`
                : `${this.chatHub.BUBBLE_OUTER}px`;
    },
});
