/**
 * One access point on its own page (Rd.view.common.pnlSidePage): page head (crumb back to its
 * profile, name, model, state) and a side menu with Classic's AP screens in one: Monitor
 * (Classic's View tab and its More info tab) and Configure (Classic's Edit window and VPN
 * connections tab). Routed by Rd.controller.cAps (#cloud/:cloudId/aps/:apId[/:part]).
 */
Ext.define('Rd.view.aps.pnlAp', {
    extend      : 'Rd.view.common.pnlSidePage',
    xtype       : 'pnlAp',

    requires    : [
        'Rd.view.common.pnlSidePage',
        'Rd.view.aps.vcAp',
        'Rd.view.aps.gridApList',
        'Rd.view.aps.pnlApOverview',
        'Rd.view.aps.pnlApClients',
        'Rd.view.aps.pnlApCommands',
        'Rd.view.aps.pnlApInternet',
        'Rd.view.aps.pnlApBandwidth',
        'Rd.view.aps.pnlApSqm',
        'Rd.view.aps.pnlApWan',
        'Rd.view.aps.pnlApVpn',
        'Rd.view.aps.pnlApVpnSetup'
    ],

    controller  : 'vcAp'
});
