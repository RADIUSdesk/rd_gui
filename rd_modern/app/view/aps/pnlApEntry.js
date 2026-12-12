/**
 * Right-side drawer to add or edit one SSID of an AP profile (Classic's winAccessPointAddEntry
 * and winAccessPointEditEntry): the mesh's entry point drawer (Rd.view.meshes.pnlMeshEntry),
 * whose fields are the same, with the AP wording.
 *
 *   Rd.view.aps.pnlApEntry.open(profileId, entryId | null, onSaved)
 */
Ext.define('Rd.view.aps.pnlApEntry', {
    extend      : 'Rd.view.meshes.pnlMeshEntry',
    xtype       : 'pnlApEntry',

    requires    : [
        'Rd.view.meshes.pnlMeshEntry',
        'Rd.view.aps.vcApEntry'
    ],

    statics: {
        open: function (profileId, entryId, onSaved) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.aps.pnlApEntry');
                Ext.Viewport.add(d);
            }
            d.getController().start(profileId, entryId, onSaved);
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close();
            }
        },

        /** Calls fn on every item config under list (depth first). */
        walk: function (list, fn) {
            (list || []).forEach(function (i) {
                if (!i) { return; }
                fn(i);
                if (Ext.isArray(i.items)) { Rd.view.aps.pnlApEntry.walk(i.items, fn); }
            });
        },

        /** The text of a switch row (pnlMeshEntry.toggle) whose field is name. */
        retext: function (list, name, title, sub) {
            Rd.view.aps.pnlApEntry.walk(list, function (i) {
                if (i.cls === 'rd-switch' && i.items && i.items[1] && i.items[1].name === name) {
                    i.items[0].html = '<div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '');
                }
            });
        }
    },

    controller  : 'vcApEntry',

    buildItems: function () {
        var items = this.callParent(), R = Rd.view.aps.pnlApEntry.retext;
        R(items, 'apply_to_all', 'On all access points', 'Off: only on the access points that pick it in their own settings');
        R(items, 'auto_nasid', 'Generate NAS ID', 'Made from the SSID and the id of this entry');
        R(items, 'ieee802r', '802.11r Fast Transition', 'Faster roaming between access points');
        return items;
    }
});
