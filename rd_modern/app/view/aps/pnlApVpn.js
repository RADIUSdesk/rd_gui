/** Monitor › VPN tunnels of an AP (Classic's pnlApViewVpn): its VPN connections, their sessions and traffic. */
Ext.define('Rd.view.aps.pnlApVpn', {
    extend      : 'Rd.view.aps.pnlApStats',
    xtype       : 'pnlApVpn',

    requires    : ['Rd.view.aps.pnlApStats', 'Rd.view.aps.vcApVpn'],

    controller  : 'vcApVpn',
    TITLE       : 'VPN tunnels',
    CHART_TITLES: ['Received', 'Sent']
});
