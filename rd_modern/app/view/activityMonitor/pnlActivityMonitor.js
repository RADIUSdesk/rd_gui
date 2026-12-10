/**
 * Activity monitor: accounting sessions, online now (default) or all of them. Layout in
 * Rd.view.common.pnlList. "Authentication data" in the header opens the authentication log
 * (Classic's second tab) as its own page.
 */
Ext.define('Rd.view.activityMonitor.pnlActivityMonitor', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlActivityMonitor',

    requires    : [
        'Rd.view.activityMonitor.vcActivityMonitor',
        'Rd.view.activityMonitor.gridRadaccts'
    ],

    controller          : 'vcActivityMonitor',
    pageTitle           : 'Activity monitor',
    searchPlaceholder   : 'Search username',
    gridXtype           : 'gridRadaccts',

    toolbarFilters: [{
        // Classic's "Show only currently connected" toggle
        xtype       : 'segmentedbutton',
        reference   : 'fWhen',
        cls         : 'rd-seg',
        allowMultiple: false,
        allowDepress: false,
        value       : 'online',
        items       : [
            { text: 'Online now', value: 'online' },
            { text: 'All sessions', value: 'all' }
        ],
        listeners   : { change: 'onWhenChange' }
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
    }, {
        // Start and stop times are shown in this timezone (the user's own by default)
        xtype       : 'combobox',
        reference   : 'fTz',
        cls         : 'rd-chip rd-tz',
        width       : 250,
        label       : 'Time zone',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        queryMode   : 'local',
        displayField: 'name',
        valueField  : 'id',
        forceSelection: true,
        anyMatch    : true,
        clearable   : false,
        store       : { fields: ['id', 'name'], data: [] },
        listeners   : { select: 'onTzChange' }
    }, {
        // Classic's "Include more info (loads slower)": Permanent user details of online sessions
        xtype       : 'button',
        reference   : 'moreInfo',
        cls         : 'rd-btn rd-toggle',
        text        : 'More info',
        iconCls     : 'x-fa fa-info-circle',
        enableToggle: true,
        tooltip     : 'Add the Permanent user details (admin state, site, extra field). Loads slower.',
        listeners   : { pressedchange: 'onMoreInfo' }
    }]
});
