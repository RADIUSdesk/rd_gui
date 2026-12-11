/** Configure › General (Rd.view.meshes.pnlMeshGeneral). */
Ext.define('Rd.view.meshes.vcMeshGeneral', {
    extend  : 'Rd.view.meshes.vcMeshForm',
    alias   : 'controller.vcMeshGeneral',

    requires: [
        'Rd.view.meshes.pnlMeshGroupPick'
    ],

    SAVED_TEXT: 'Saved the mesh',

    load: function (meshId) {
        return this.api().settings(meshId);
    },

    afterFill: function (d) {
        this.network = null;        // Only sent when picked
        this.renderGroup(Rd.view.meshes.vcMeshGeneral.groupText(d.tag_path), !d.network_id && /orphaned/i.test(d.tag_path || ''));
    },

    renderGroup: function (text, orphaned, changed) {
        var U = Rd.util.Ui;
        this.lookup('group').setHtml('<div class="lbl">Group</div><div class="v' + (orphaned ? ' bad' : '') + '">' +
            (text ? U.esc(text) : '<span class="rd-muted">Not in a group</span>') +
            (orphaned ? ' <span class="rd-tag">Its network was deleted</span>' : '') +
            (changed ? ' <span class="rd-tag">Changed</span>' : '') + '</div>');
    },

    onPickGroup: function () {
        var me = this;
        Rd.view.meshes.pnlMeshGroupPick.pick(me.network ? me.network.id : ((me.loaded && me.loaded.network_id) || ''), function (n) {
            me.network = n;
            me.renderGroup(Rd.util.Session.cloudName + ' › ' + n.site + ' › ' + n.name, false, true);
            me.markDirty();
        });
    },

    values: function () {
        var v = this.callParent();
        v.name = String(v.name || '').trim();
        if (this.network) { v.network_id = this.network.id; }
        return v;
    },

    save: function (meshId, v) {
        return this.api().editGeneral(meshId, v);
    },

    afterSave: function () {
        this.refreshPage();
    },

    statics: {
        /** tag_path is HTML (icons, <br> between cloud, site and network): "Cloud › Site › Network". */
        groupText: function (html) {
            var doc;
            if (!html || /NOT IN GROUP|ORPHANED/i.test(html)) { return ''; }
            // DOMParser: an inert document, nothing in the HTML runs or loads
            doc = new DOMParser().parseFromString(String(html).replace(/<br\s*\/?>/gi, ' › '), 'text/html');
            return doc.body.textContent.replace(/\s+/g, ' ').replace(/^\s*›\s*|\s*›\s*$/g, '').trim();
        }
    }
});
