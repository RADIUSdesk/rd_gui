/**
 * Authentication data (Classic's second Activity monitor tab): every authentication request
 * with its reply, newest first. Its own page under the Activity monitor; layout in
 * Rd.view.common.pnlList.
 */
Ext.define('Rd.view.activityMonitor.pnlAuthData', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlAuthData',

    requires    : [
        'Rd.view.activityMonitor.vcAuthData',
        'Rd.view.activityMonitor.gridRadpostauths'
    ],

    controller          : 'vcAuthData',
    pageTitle           : 'Authentication data',
    searchPlaceholder   : 'Search username',
    gridXtype           : 'gridRadpostauths',

    toolbarFilters: [{
        xtype       : 'selectfield',
        reference   : 'fReply',
        cls         : 'rd-chip',
        width       : 160,
        label       : 'Reply',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [
            { text: 'Any',    value: '' },
            { text: 'Accept', value: 'Accept' },
            { text: 'Reject', value: 'Reject' }
        ],
        listeners   : { change: 'applyFilters' }
    }, {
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
    }]
});
