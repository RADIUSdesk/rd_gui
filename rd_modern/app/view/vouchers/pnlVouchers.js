/**
 * Vouchers list: search, Realm and Status filters, column filter chips, multi-select with
 * a selection bar, server-side paging (layout in Rd.view.common.pnlList). Tapping a row
 * routes to #cloud/:cloudId/vouchers/:id, which opens the pnlVoucher drawer.
 */
Ext.define('Rd.view.vouchers.pnlVouchers', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlVouchers',

    requires    : [
        'Rd.view.vouchers.vcVouchers',
        'Rd.view.vouchers.gridVouchers'
    ],

    controller          : 'vcVouchers',
    pageTitle           : 'Vouchers',
    searchPlaceholder   : 'Search voucher',
    gridXtype           : 'gridVouchers',

    toolbarFilters: [{
        xtype       : 'selectfield',
        reference   : 'fRealm',
        cls         : 'rd-chip',
        width       : 190,
        label       : 'Realm',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [{ text: 'Any', value: '' }],
        listeners   : { change: 'applyFilters' }
    }, {
        xtype       : 'selectfield',
        reference   : 'fStatus',
        cls         : 'rd-chip',
        width       : 170,
        label       : 'Status',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [
            { text: 'Any',      value: '' },
            { text: 'New',      value: 'new' },
            { text: 'Used',     value: 'used' },
            { text: 'Depleted', value: 'depleted' },
            { text: 'Expired',  value: 'expired' }
        ],
        listeners   : { change: 'applyFilters' }
    }]
});
