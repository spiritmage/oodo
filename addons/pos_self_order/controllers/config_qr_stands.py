import json

from odoo import http
from odoo.http import request


class PosQrController(http.Controller):

    @http.route('/pos/free_qr_stands/<int:config_id>', type='http', auth='user')
    def qr_stands_redirect(self, config_id, **kwargs):
        pos_config = request.env['pos.config'].browse(config_id).exists()
        config_qr_data = pos_config.get_pos_qr_order_data()
        if config_qr_data and config_qr_data.get('success') and config_qr_data.get('redirect_url'):
            html_form = f"""
                <html>
                    <body onload="document.forms[0].submit()">
                        <form action="{config_qr_data.get("redirect_url")}" method="post">
                        <input type="hidden" name="csrf_token" t-att-value="request.csrf_token()"/>
                        <input type="hidden" name="db_name" value="{config_qr_data.get('db_name')}"/>
                        <input type="hidden" name="table_data" value='{json.dumps(config_qr_data.get('table_data'))}'/>
                        <input type="hidden" name="self_ordering_mode" value="{config_qr_data.get('self_ordering_mode')}"/>
                        <input type="hidden" name="zip_archive" value="{config_qr_data.get('zip_archive')}"/>
                        </form>
                    </body>
                </html>
            """
            return request.make_response(html_form, headers=[('Content-Type', 'text/html')])
        return request.not_found()
