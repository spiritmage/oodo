# Part of Odoo. See LICENSE file for full copyright and licensing details.

{
    'name': 'POS Self Order - Event',
    'category': 'Sales/Point Of Sale',
    'version': '1.0',
    'summary': 'Link module between PoS Self Order and Event',
    'depends': ['pos_self_order', 'pos_event'],
    'installable': True,
    'auto_install': True,
    'assets': {
        'pos_self_order.assets': [
            'pos_self_order_event/static/src/**/*',
            'pos_event/static/src/app/models/data_service_options.js',
            'pos_event/static/src/app/models/product_template.js',
            'pos_event/static/src/app/models/event_event.js',
        ],
    },
    'author': 'Odoo IN Pvt Ltd',
    'license': 'LGPL-3',
}
