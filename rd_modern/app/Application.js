/**
 * RADIUSdesk Modern GUI.
 *
 * Routing (all bookmarkable):
 *   #login                          login screen
 *   #users                          permanent users in the current cloud
 *   #cloud/:cloudId/users           permanent users in a given cloud
 *   #cloud/:cloudId/users/:userId   ... with that user's drawer open
 *   #cloud/:cloudId/users/import-failures  rows a CSV import could not add
 *   #vouchers                       vouchers in the current cloud
 *   #cloud/:cloudId/vouchers        vouchers in a given cloud
 *   #cloud/:cloudId/vouchers/:id    ... with that voucher's drawer open
 *   #activity                       Activity monitor (sessions) in the current cloud
 *   #cloud/:cloudId/activity        Activity monitor in a given cloud
 *   #cloud/:cloudId/activity/auth   its Authentication data page
 *   #radius-clients                 RADIUS clients (NASes) in the current cloud
 *   #cloud/:cloudId/radius-clients  RADIUS clients in a given cloud
 *   #cloud/:cloudId/radius-clients/:id      ... with that client's drawer open
 *   #cloud/:cloudId/radius-clients/unknown  unknown clients (NASes no client matches)
 *   #nas                            NAS devices (clients known by IP) in the current cloud
 *   #cloud/:cloudId/nas             NAS devices in a given cloud
 *   #cloud/:cloudId/nas/:id         ... with that NAS's drawer open
 *   #realms                         RADIUS realms in the current cloud
 *   #cloud/:cloudId/realms/:realmId/vlans        VLANs of a realm
 *   #cloud/:cloudId/realms/:realmId/vlans/:id    ... with that VLAN's drawer open
 *   #cloud/:cloudId/realms/:realmId/pmks         PMKs (and SSIDs) of a realm
 *   #cloud/:cloudId/realms/:realmId/passpoint    Passpoint (Hotspot 2.0) profile of a realm
 *   #cloud/:cloudId/realms          RADIUS realms in a given cloud
 *   #cloud/:cloudId/realms/:id      ... with that realm's drawer open
 *   #profiles                       RADIUS profiles in the current cloud
 *   #cloud/:cloudId/profiles        RADIUS profiles in a given cloud
 *   #cloud/:cloudId/profiles/:id    ... with that profile's editor drawer open
 *   #profile-components                       RADIUS profile components in the current cloud
 *   #cloud/:cloudId/profile-components        RADIUS profile components in a given cloud
 *   #cloud/:cloudId/profile-components/:id    ... with that component's drawer open
 *   #meshes                         MESHdesk mesh networks in the current cloud
 *   #cloud/:cloudId/meshes          mesh networks in a given cloud
 *   #cloud/:cloudId/meshes/:meshId          one mesh on its own page (Overview)
 *   #cloud/:cloudId/meshes/:meshId/:part    ... another screen of that mesh's menu
 *   #ap-profiles                    APdesk AP profiles in the current cloud
 *   #cloud/:cloudId/ap-profiles     AP profiles in a given cloud
 *   #cloud/:cloudId/ap-profiles/:profileId        one AP profile on its own page (Overview)
 *   #cloud/:cloudId/ap-profiles/:profileId/:part  ... another screen of that profile's menu
 *   #cloud/:cloudId/aps             every access point of the cloud
 *   #cloud/:cloudId/aps/:apId       one access point on its own page (Overview)
 *   #cloud/:cloudId/aps/:apId/:part ... another screen of that AP's menu
 *   #settings                       your own settings (drawer over the current page)
 *
 * Every route except #login is guarded: without a valid token the app remembers the
 * hash, shows the login screen, and returns to that hash after a good login.
 */
Ext.define('Rd.Application', {
    extend      : 'Ext.app.Application',
    name        : 'Rd',

    requires    : [
        'Rd.util.Session',
        'Rd.util.Ui',

        // Usage graphs (Sencha Charts): series tooltips and the legend are created by type
        'Ext.chart.CartesianChart',
        'Ext.chart.axis.Numeric',
        'Ext.chart.axis.Category',
        'Ext.chart.series.Bar',
        'Ext.chart.interactions.ItemHighlight',
        'Ext.tip.ToolTip',

        // The production build only bundles framework classes that are required somewhere.
        // Fields create their validators by alias at runtime (emailfield adds 'email',
        // required adds 'presence', ...), so Cmd can't see them: list them here.
        // Without these, every form with an email field failed to open in production.
        'Ext.data.validator.Email',
        'Ext.data.validator.Presence',
        'Ext.data.validator.Format',
        'Ext.data.validator.Length',
        'Ext.data.validator.Range',
        'Ext.data.validator.Number',
        'Ext.data.validator.Url',
        'Ext.data.validator.IPAddress',
        'Ext.data.validator.Date',

        // Classes used only by xtype / Ext.create in the views (kept explicit so the
        // production bundle never depends on what Cmd happens to detect).
        'Ext.Sheet',
        'Ext.Dialog',
        'Ext.MessageBox',
        'Ext.LoadMask',
        'Ext.tab.Panel',
        'Ext.form.Panel',
        'Ext.SegmentedButton',
        'Ext.menu.Menu',
        'Ext.menu.RadioItem',
        'Ext.menu.Separator',
        'Ext.field.Text',
        'Ext.field.TextArea',
        'Ext.field.Email',
        'Ext.field.Password',
        'Ext.field.Number',
        'Ext.field.Spinner',
        'Ext.field.Select',
        'Ext.field.ComboBox',
        'Ext.field.Date',
        'Ext.field.Toggle',
        'Ext.field.File',
        'Ext.grid.Grid',
        'Ext.grid.column.Selection',
        'Ext.grid.menu.SortAsc',
        'Ext.grid.menu.SortDesc'
    ],

    controllers : [
        'cMain',
        'cLogin',
        'cPermanentUsers',
        'cVouchers',
        'cProfiles',
        'cProfileComponents',
        'cRealms',
        'cRealmVlans',
        'cRealmPmks',
        'cRealmPasspoint',
        'cDynamicClients',
        'cNas',
        'cUnknownClients',
        'cActivityMonitor',
        'cAuthData',
        'cImportFailures',
        'cDevices',
        'cTopUps',
        'cTopUpTransactions',
        'cMeshes',
        'cMeshNodeLists',
        'cUnknownNodes',
        'cApProfiles',
        'cAps',
        'cSettings'
    ],

    defaultToken: 'users',

    launch: function () {
        var boot = document.getElementById('rd-boot');
        if (boot) {
            boot.parentNode.removeChild(boot);
        }
    },

    onAppUpdate: function () {
        window.location.reload();
    }
});
