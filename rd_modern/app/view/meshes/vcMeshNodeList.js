/**
 * Every node of every mesh. A row tap opens the node in the same drawer as its mesh's Nodes
 * screen; Open mesh goes to its mesh. Classic's Add (pick a mesh first) is the mesh's own
 * Nodes screen or Unknown nodes here. Restart (Classic's power button) works on the selected
 * nodes of any mesh, and cancels the restart of a node that still waits for it; commands stay
 * on the mesh's monitor screens.
 */
Ext.define('Rd.view.meshes.vcMeshNodeList', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcMeshNodeList',

    requires: [
        'Rd.store.sMeshNodeLists'
    ],

    STORE       : 'Rd.store.sMeshNodeLists',
    API         : 'cMeshNodeLists',
    COLS_KEY    : 'rd-mesh-nodes-columns-v1',
    NOUN        : ['node', 'nodes'],
    TITLE       : 'Mesh nodes',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        back        : { place: 'head', text: 'Mesh networks', icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        unknown     : { place: 'head', text: 'Unknown nodes', icon: 'fa-question-circle', fn: 'onUnknown' },
        view        : { place: 'bulk', text: 'Open',      icon: 'fa-search',  fn: 'onOpenSel', single: true },
        mesh        : { place: 'bulk', text: 'Open mesh', icon: 'fa-sitemap', fn: 'onMeshSel', single: true },
        restart     : { place: 'bulk', text: 'Restart',   icon: 'fa-power-off', fn: 'onRestartSel' },
        'delete'    : { place: 'bulk', text: 'Delete',    icon: 'fa-trash',   fn: 'onBulkDelete', cls: 'danger' }
    },

    renderActions: function (rights) {
        if (rights) {
            var ids = ['back', 'unknown'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/meshes">Mesh networks</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + ' · the nodes of every mesh in this cloud</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cMeshes').listHash());
    },

    onUnknown: function () {
        this.redirectTo(Rd.getApplication().getController('cUnknownNodes').listHash());
    },

    onRowTap: function (grid, loc) {
        var me = this;
        if (!loc.record || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).up('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        if (loc.event && Ext.fly(loc.event.target).up('a', 3)) {
            return;     // The mesh link
        }
        me.afterRowTap(function () { me.open(loc.record); });
    },

    onOpenSel: function () {
        var r = this.one();
        if (r) { this.open(r); }
    },

    open: function (r) {
        var me = this;
        Rd.view.meshes.pnlMeshNode.open(r.get('mesh_id'), r.getId(), function () { me.store.load(); });
    },

    onMeshSel: function () {
        var r = this.one();
        if (r) { this.redirectTo(Rd.getApplication().getController('cMeshes').meshHash(r.get('mesh_id'), 'nodes')); }
    },

    /** Send Restart to the selected nodes; as in Classic, a pending restart is cancelled instead. */
    onRestartSel: function () {
        var me = this, sel = me.selected();
        if (!sel.length) { return; }
        Rd.getApplication().getController('cMeshes').confirmRestart(sel.map(function (r) {
            return { id: r.getId(), name: r.get('name'), reboot_flag: r.get('reboot_flag'), mesh_id: r.get('mesh_id') };
        }), function () {
            me.onClearSelection();
            me.store.load();
        });
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b> from mesh <b>' + U.esc(sel[0].get('mesh')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'Its settings go with it. ' + (ids.length === 1 ? 'The device then shows up' : 'The devices then show up') + ' under Unknown nodes when ' + (ids.length === 1 ? 'it next asks' : 'they next ask') + ' for a config.',
            function (btn) {
                if (btn !== 'yes') { return; }
                Rd.getApplication().getController('cMeshes').deleteNodes(ids).then(function () {
                    U.toast('Deleted ' + what);
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
    }
});
