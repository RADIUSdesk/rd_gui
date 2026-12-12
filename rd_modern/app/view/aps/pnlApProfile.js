/**
 * One AP profile on its own page (Rd.view.common.pnlSidePage): page head (crumb back to AP
 * profiles, name, AP counts) and a side menu: Monitor (Overview of its access points) and
 * Configure (Classic's profile "Edit" tab). Routed by Rd.controller.cApProfiles
 * (#cloud/:cloudId/ap-profiles/:profileId[/:part]).
 */
Ext.define('Rd.view.aps.pnlApProfile', {
    extend      : 'Rd.view.common.pnlSidePage',
    xtype       : 'pnlApProfile',

    requires    : [
        'Rd.view.common.pnlSidePage',
        'Rd.view.aps.vcApProfile',
        'Rd.view.aps.pnlApProfileOverview',
        'Rd.view.aps.pnlApProfileMap',
        'Rd.view.aps.pnlApProfileGeneral'
    ],

    controller  : 'vcApProfile'
});
