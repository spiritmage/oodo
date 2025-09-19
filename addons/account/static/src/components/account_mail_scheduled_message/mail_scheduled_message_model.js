import { patch } from "@web/core/utils/patch";
import { RPCError } from "@web/core/network/rpc";
import { ScheduledMessage } from "@mail/chatter/web/scheduled_message_model";

// account specific modifications
patch(ScheduledMessage.prototype, {
    async cancel() {
        await this.store.env.services.orm.call("mail.scheduled.message", "account_log_cancellation", [
            this.id,
        ]);
        super.cancel();
    },
    // Need to patch this method to raise the server-side error
    async send() {
        try {
            await this.store.env.services.orm.call("mail.scheduled.message", "post_message", [
                this.id,
            ]);
        } catch(error) {
            if (error instanceof RPCError) {
                throw error;  // re-raise only errors from server-side
            }
            return;
        }
    }
})
