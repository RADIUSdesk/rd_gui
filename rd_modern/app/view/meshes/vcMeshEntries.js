/** Configure › Entry points (Rd.view.meshes.pnlMeshEntries). */
Ext.define('Rd.view.meshes.vcMeshEntries', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshEntries',

    init: function () {
        var me = this;
        me.lookup('list').on('painted', function (c) {
            c.el.on('click', me.onListClick, me);
        }, me, { single: true });
        me.reload();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    /** What subclasses for other pages (an AP profile's SSIDs) change. */
    recordId: function () { return this.getView().getMeshId(); },
    drawer: function () { return Rd.view.meshes.pnlMeshEntry; },
    TXT: {
        title   : 'Entry points',
        none    : 'No entry points yet',
        empty   : 'Entry points are the SSIDs the nodes of this mesh broadcast. Add one, then connect it to an exit point to give its clients a way out.',
        some    : ['Some nodes', 'Only on the nodes picked in their node settings'],
        deleted : 'Nodes stop broadcasting it from the next time they fetch their configuration.'
    },

    reload: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('reloadBtn');
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        me.api().entries(me.recordId()).then(function (items) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.items = items;
            me.render();
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the entry points')) + '</p></div>');
        });
    },

    render: function () {
        var me = this, U = Rd.util.Ui, P = Rd.view.meshes.pnlMeshEntries, items = me.items || [];
        me.lookup('title').setHtml('<b>' + me.TXT.title + '</b> <span class="rd-muted">' + items.length + '</span>');
        if (!items.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder"><i class="x-fa fa-wifi"></i><h2>' + me.TXT.none + '</h2>' +
                '<p>' + me.TXT.empty + '</p></div>');
            return;
        }
        me.lookup('list').setHtml('<div class="rd-entrylist">' + items.map(function (e) {
            var tags = [], open = e.encryption === 'none';
            if (e.hidden) { tags.push('<span class="rd-tag">Hidden</span>'); }
            if (e.isolate) { tags.push('<span class="rd-tag">Client isolation</span>'); }
            if (!e.apply_to_all) { tags.push('<span class="rd-tag" title="' + me.TXT.some[1] + '">' + me.TXT.some[0] + '</span>'); }
            if (e.ieee802r) { tags.push('<span class="rd-tag">802.11r</span>'); }
            if (e.hotspot2_enable) { tags.push('<span class="rd-tag">Hotspot 2.0</span>'); }
            if (e.chk_schedule) { tags.push('<span class="rd-tag"><i class="x-fa fa-clock"></i> Schedule</span>'); }
            return '<div class="rd-entry-row" data-id="' + e.id + '" tabindex="0" role="button">' +
                '<div class="ic' + (open ? ' open' : '') + '"><i class="x-fa fa-' + (open ? 'lock-open' : 'lock') + '"></i></div>' +
                '<div class="main"><div class="n">' + U.esc(e.name) + '</div>' +
                '<div class="s">' + U.esc(P.SECURITY[e.encryption] || e.encryption) + ' · ' + U.esc(P.BANDS[e.frequency_band] || e.frequency_band || '') + '</div>' +
                (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') + '</div>' +
                '<div class="exit">' + (e.connected_to_exit ? '<span class="rd-pill ok"><i class="x-fa fa-check"></i> Has an exit</span>' :
                    '<span class="rd-pill warn" title="Clients on this SSID have no way out until an exit point uses it">No exit point</span>') + '</div>' +
                '<button class="rd-iconbtn-raw" data-act="delete" data-id="' + e.id + '" title="Delete" aria-label="Delete ' + U.esc(e.name) + '"><i class="x-fa fa-trash-alt"></i></button>' +
                '</div>';
        }).join('') + '</div>');
    },

    onListClick: function (e) {
        var del = e.getTarget('[data-act=delete]'), row = e.getTarget('.rd-entry-row');
        if (del) {
            e.stopEvent();
            this.onDelete(parseInt(del.getAttribute('data-id'), 10));
        } else if (row) {
            this.onEdit(parseInt(row.getAttribute('data-id'), 10));
        }
    },

    find: function (id) {
        return Ext.Array.findBy(this.items || [], function (e) { return e.id === id; });
    },

    onAdd: function () {
        var me = this;
        me.drawer().open(me.recordId(), null, function () { me.reload(); });
    },

    onEdit: function (id) {
        var me = this;
        me.drawer().open(me.recordId(), id, function () { me.reload(); });
    },

    onDelete: function (id) {
        var me = this, U = Rd.util.Ui, e = me.find(id);
        if (!e) { return; }
        U.confirm('Delete entry point', 'Delete SSID <b>' + U.esc(e.name) + '</b>? ' + me.TXT.deleted, function (btn) {
            if (btn !== 'yes') { return; }
            me.api().deleteEntries([id]).then(function () {
                U.toast('Deleted ' + e.name);
                me.reload();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete ' + e.name));
            });
        });
    }
});
