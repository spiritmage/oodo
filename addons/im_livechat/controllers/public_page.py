

from werkzeug.exceptions import NotFound

from odoo.http import route, request
from odoo.tools import consteq
from odoo.addons.mail.tools.discuss import Store
from odoo.addons.mail.controllers.discuss.public_page import PublicPageController


class LivechatPublicPageController(PublicPageController):
    @route()
    def discuss_channel_invitation(self, channel_id, invitation_token, email_token=None):
        channel = request.env["discuss.channel"].browse(channel_id).exists()
        if not channel.sudo().livechat_end_dt:
            return super().discuss_channel_invitation(channel_id, invitation_token, email_token=email_token)
        if not channel or not channel.sudo().uuid or not consteq(channel.sudo().uuid, invitation_token):
            raise NotFound()
        validated_channels = request.session.get('validated_channels', {})
        validated_channels[channel_id] = True
        request.session['validated_channels'] = validated_channels
        store = Store().add_global_values(isChannelTokenSecret=True)
        return self._response_discuss_channel_invitation(store, channel)

    @route()
    def discuss_channel(self, channel_id, *, highlight_message_id=None):
        validated_channels = request.session.get('validated_channels', {})
        if str(channel_id) not in validated_channels:
            return super().discuss_channel(channel_id, highlight_message_id=highlight_message_id)
        channel = request.env["discuss.channel"].sudo().search([("id", "=", channel_id)])
        return self._response_discuss_public_template(Store(), channel)
