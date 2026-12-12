/** Configure › Nodes (Rd.view.meshes.pnlMeshNodes). */
Ext.define('Rd.view.meshes.vcMeshNodes', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshNodes',

    requires: ['Rd.view.meshes.MeshMonitor'],

    init: function () {
        var me = this;
        me.lookup('list').on('painted', function (c) {
            c.el.on('click', me.onListClick, me);
            c.el.on('keydown', function (e) {
                if ((e.getKey() === e.ENTER || e.getKey() === e.SPACE) && e.getTarget('.rd-entry-row') && !e.getTarget('button')) {
                    e.preventDefault();
                    me.onListClick(e);
                }
            });
        }, me, { single: true });
        me.reload();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    reload: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('reloadBtn'), meshId = me.getView().getMeshId();
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        Ext.Promise.all([me.api().nodes(meshId), me.api().nodeLists(meshId)]).then(function (r) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.items = r[0];
            me.photos = {};
            r[1].hardwares.forEach(function (h) { me.photos[h.id] = h.photo_file_name; });
            me.render();
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the nodes')) + '</p></div>');
        });
    },

    /** The page head counts the nodes: refresh it after a change. */
    refreshPage: function () {
        var page = this.getView().up('pnlMesh');
        if (page && page.getController().loadSummary) { page.getController().loadSummary(); }
    },

    render: function () {
        var me = this, U = Rd.util.Ui, P = Rd.view.meshes.pnlMeshNodes, all = me.items || [],
            q = String(me.lookup('search').getValue() || '').trim().toLowerCase(), items;
        if (!me.items) { return; }
        items = !q ? all : all.filter(function (n) {
            return [n.name, n.description, n.mac, n.hw_human, n.ip].join(' ').toLowerCase().indexOf(q) !== -1 ||
                [n.mac].join('').replace(/[^0-9a-f]/gi, '').toLowerCase().indexOf(q.replace(/[^0-9a-f]/gi, '')) !== -1 && q.replace(/[^0-9a-f]/gi, '').length >= 4;
        });
        me.lookup('title').setHtml('<b>Nodes</b> <span class="rd-muted">' + all.length + '</span>');
        if (!all.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder"><i class="x-fa fa-sitemap"></i><h2>No nodes yet</h2>' +
                '<p>Add a node with its MAC address and model. When it boots with MESHdesk firmware it finds this mesh and fetches its settings.</p></div>');
            return;
        }
        if (!items.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder small"><p>No node matches <b>' + U.esc(q) + '</b>.</p></div>');
            return;
        }
        me.lookup('list').setHtml('<div class="rd-entrylist">' + items.map(function (n) {
            var tags = [], link = n.wbw_active ? 'wifi' : n.qmi_active ? 'qmi' : n.mwan_active ? 'mwan' : null, l = link && P.LINKS[link];
            if (l) { tags.push('<span class="rd-tag info"><i class="x-fa ' + l[1] + '"></i> ' + U.esc(l[0]) + '</span>'); }
            (n.static_entries || []).forEach(function (e) { tags.push('<span class="rd-tag"><i class="x-fa fa-wifi"></i> ' + U.esc(e.name) + '</span>'); });
            return '<div class="rd-entry-row" data-id="' + n.id + '" tabindex="0" role="button">' +
                '<div class="rd-nodepic"><img src="' + P.photo(me.photos[n.hardware]) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></div>' +
                '<div class="main"><div class="n">' + Rd.view.meshes.MeshMonitor.flagsHtml(n, { gw: true }) + U.esc(n.name) + (n.description ? ' <span class="rd-muted">' + U.esc(n.description) + '</span>' : '') + '</div>' +
                '<div class="s">' + U.esc(n.hw_human || n.hardware) + ' · <span class="rd-mono">' + U.esc(n.mac) + '</span>' + (n.ip ? ' · <span class="rd-mono">' + U.esc(n.ip) + '</span>' : '') + '</div>' +
                (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') + '</div>' +
                '<div class="exit rd-muted">' + (n.last_contact ? 'Seen ' + U.esc(Ext.util.Format.date(new Date(n.last_contact), 'j M Y H:i')) : 'Never seen') + '</div>' +
                '<button class="rd-iconbtn-raw" data-act="delete" data-id="' + n.id + '" title="Delete" aria-label="Delete ' + U.esc(n.name) + '"><i class="x-fa fa-trash-alt"></i></button>' +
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
        return Ext.Array.findBy(this.items || [], function (n) { return n.id === id; });
    },

    saved: function () {
        this.reload();
        this.refreshPage();
    },

    onAdd: function () {
        var me = this;
        Rd.view.meshes.pnlMeshNode.open(me.getView().getMeshId(), null, function () { me.saved(); });
    },

    onEdit: function (id) {
        var me = this;
        Rd.view.meshes.pnlMeshNode.open(me.getView().getMeshId(), id, function () { me.saved(); });
    },

    onDelete: function (id) {
        var me = this, U = Rd.util.Ui, n = me.find(id);
        if (!n) { return; }
        U.confirm('Delete node', 'Delete <b>' + U.esc(n.name) + '</b> (' + U.esc(n.mac) + ')? Its settings and history go too. ' +
            'If it is still running, it shows up as an unknown node the next time it contacts the server.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().deleteNodes([id]).then(function () {
                U.toast('Deleted ' + n.name);
                me.saved();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete the node'));
            });
        });
    }
});
