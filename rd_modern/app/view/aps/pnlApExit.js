/**
 * Right-side drawer to add or edit one exit point of an AP profile (Classic's
 * winAccessPointAddExit and winAccessPointEditExit): the mesh's exit drawer
 * (Rd.view.meshes.pnlMeshExit) without what APs do not have (auto detect, the NAS ID of the
 * portal), with the AP's upstream field and the portal's "connect and redirect".
 *
 *   Rd.view.aps.pnlApExit.open(profileId, exitId | null, onSaved)
 */
Ext.define('Rd.view.aps.pnlApExit', {
    extend      : 'Rd.view.meshes.pnlMeshExit',
    xtype       : 'pnlApExit',

    requires    : [
        'Rd.view.meshes.pnlMeshExit',
        'Rd.view.aps.pnlApEntry',
        'Rd.view.aps.vcApExit'
    ],

    statics: {
        open: function (profileId, exitId, onSaved) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApExit');
                Ext.Viewport.add(d);
            }
            d.getController().start(profileId, exitId, onSaved);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        }
    },

    controller  : 'vcApExit',

    buildItems: function () {
        var items = this.callParent(), A = Rd.view.aps.pnlApEntry, T = Rd.view.meshes.pnlMeshEntry.toggle;
        A.walk(items, function (i) {
            // No auto detect on an AP
            if (i.cls === 'rd-switch' && i.items && i.items[1] && i.items[1].name === 'auto_detect') {
                i.hidden = true;
                i.items[1].disabled = true;
            }
            if (i.name === 'mesh_exit_upstream_id') { i.name = 'ap_profile_exit_upstream_id'; }
            // AP exits have no name (and the portal's table would check one)
            if (i.name === 'radius_nasid' || i.name === 'name') {
                i.hidden = true;
                i.disabled = true;
            }
            if (i.cls === 'rd-switch' && i.items && i.items[1] && i.items[1].name === 'swap_octets') { i.rdAfter = true; }
        });
        // Which admin state of the access points the exit is for, under the type cards
        A.walk(items, function (i) {
            var k;
            if (!Ext.isArray(i.items)) { return; }
            for (k = 0; k < i.items.length; k++) {
                if (i.items[k] && i.items[k].reference === 'types') {
                    i.items.splice(k + 1, 0, {
                        xtype   : 'container',
                        reference: 'adminBox',
                        cls     : 'rd-field rd-segfield',
                        layout  : 'auto',
                        margin  : '12 0 0 0',
                        items   : [
                            { xtype: 'component', cls: 'rd-lbl', html: 'For access points that are' },
                            {
                                xtype       : 'segmentedbutton',
                                reference   : 'adminState',
                                cls         : 'rd-seg',
                                allowDepress: false,
                                value       : 'active',
                                items       : [{ text: 'Active', value: 'active', iconCls: 'x-fa fa-play' }, { text: 'Suspended', value: 'suspended', iconCls: 'x-fa fa-pause' },
                                    { text: 'Deactivated', value: 'inactive', iconCls: 'x-fa fa-stop' }],
                                listeners   : { change: 'onAdminState' }
                            },
                            { xtype: 'component', reference: 'adminHint', cls: 'rd-hint', margin: '6 0 0 0' }
                        ]
                    });
                    return;
                }
            }
        });
        // Connect and redirect: after the portal's switches, before its DNS
        A.walk(items, function (i) {
            var k;
            if (!Ext.isArray(i.items)) { return; }
            for (k = 0; k < i.items.length; k++) {
                if (i.items[k] && i.items[k].rdAfter) {
                    delete i.items[k].rdAfter;
                    i.items.splice(k, 0, T('connect_and_redirect', 'Connect and redirect', 'After the login, send clients to this page'), {
                        xtype   : 'container',
                        reference: 'redirectBox',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        hidden  : true,
                        margin  : '12 0 12 0',
                        defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false },
                        items   : [{
                            xtype: 'textfield', name: 'connect_and_redirect_url', label: 'Redirect to', cls: 'rd-field rd-mono full', placeholder: 'https://www.example.com',
                            required: true, requiredMessage: 'Enter the page to send clients to',
                            validators: function (v) { return /^https?:\/\/\S+$/i.test(String(v || '').trim()) ? true : 'A web address, like https://www.example.com'; }
                        }]
                    });
                    return;
                }
            }
        });
        return items;
    }
});
