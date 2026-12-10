/**
 * Permanent users list: search, Realm and Status filters, column filter chips, multi-select
 * with a bulk actions bar, server-side paging (layout in Rd.view.common.pnlList). Tapping a
 * row routes to #cloud/:cloudId/users/:id, which opens the pnlPermanentUser drawer.
 */
Ext.define('Rd.view.permanentUsers.pnlPermanentUsers', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlPermanentUsers',

    requires    : [
        'Rd.view.permanentUsers.vcPermanentUsers',
        'Rd.view.permanentUsers.gridPermanentUsers'
    ],

    controller          : 'vcPermanentUsers',
    pageTitle           : 'Permanent users',
    searchPlaceholder   : 'Search username',
    gridXtype           : 'gridPermanentUsers',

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
        width       : 180,
        label       : 'Status',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [
            { text: 'Any',        value: '' },
            { text: 'Active',     value: 'active' },
            { text: 'Expired',    value: 'expired' },
            { text: 'Suspended',  value: 'suspended' },
            { text: 'Terminated', value: 'terminated' }
        ],
        listeners   : { change: 'applyFilters' }
    }]
});
