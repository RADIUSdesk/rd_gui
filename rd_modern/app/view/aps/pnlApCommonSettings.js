/**
 * Configure › Common settings of an AP profile (Classic's pnlAccessPointCommonSettings): what
 * every access point of the profile shares. The mesh's Node settings form
 * (Rd.view.meshes.pnlMeshNodeSettings) without the mesh radio and the repeaters' LAN bridge.
 */
Ext.define('Rd.view.aps.pnlApCommonSettings', {
    extend      : 'Rd.view.meshes.pnlMeshNodeSettings',
    xtype       : 'pnlApCommonSettings',

    requires    : [
        'Rd.view.meshes.pnlMeshNodeSettings',
        'Rd.view.aps.vcApCommonSettings'
    ],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApCommonSettings',
    SAVE_TEXT   : 'Save common settings',

    formItems: function (S, F) {
        var items = this.callParent([S, F]), head = function (i) { return i.items && i.items[0] && i.items[0].html || ''; };
        items = items.filter(function (i) { return !/<h2>(Mesh radio|Ethernet bridge)<\/h2>/.test(head(i)); });
        items[0].html = 'Every access point of this profile uses these settings, from the next time it fetches its configuration.';
        Rd.view.aps.pnlApEntry.walk(items, function (i) {
            if (typeof i.html === 'string') {
                i.html = i.html.replace('Logging in to a node', 'Logging in to an access point').replace('the nodes may use', 'the access points may use')
                    .replace('on the nodes (like', 'on the access points (like').replace('How often the nodes report', 'How often the access points report')
                    .replace('What a gateway node does when it loses its way out', 'What an access point does when it loses its way out');
                i.html = i.html.replace('Run a schedule of commands on the nodes', 'Run a schedule of commands on the access points');
            }
            if (i.cls === 'rd-switch' && i.items && i.items[0] && typeof i.items[0].html === 'string') {
                i.items[0].html = i.items[0].html.replace('on the nodes', 'on the access points');
            }
        });
        return items;
    }
});
