/**
 * RADIUS → Realms → PMKs of one realm (layout in Rd.view.common.pnlList). The toolbar picks
 * the SSID (Classic's SSID combo) and, for one SSID, renames or deletes it.
 */
Ext.define('Rd.view.realms.pnlRealmPmks', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlRealmPmks',

    requires    : [
        'Rd.view.realms.vcRealmPmks',
        'Rd.view.realms.gridRealmPmks'
    ],

    controller          : 'vcRealmPmks',
    pageTitle           : 'PMKs',
    searchPlaceholder   : 'Search PPSK',
    gridXtype           : 'gridRealmPmks',

    toolbarFilters: [{
        xtype       : 'selectfield',
        reference   : 'ssidSel',
        cls         : 'rd-chip',
        label       : 'SSID',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        width       : 240,
        autoSelect  : false,
        value       : 0,
        options     : [{ text: 'All SSIDs', value: 0 }],
        listeners   : { change: 'onSsidChange' }
    }, {
        xtype       : 'button',
        reference   : 'ssidEditBtn',
        cls         : 'rd-btn ghost',
        iconCls     : 'x-fa fa-pen',
        text        : 'Rename',
        hidden      : true,
        handler     : 'onEditSsid'
    }, {
        xtype       : 'button',
        reference   : 'ssidDelBtn',
        cls         : 'rd-btn ghost danger',
        iconCls     : 'x-fa fa-trash',
        text        : 'Delete SSID',
        hidden      : true,
        handler     : 'onDelSsid'
    }]
});
