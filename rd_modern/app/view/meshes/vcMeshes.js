/**
 * Mesh networks list. Shared list behaviour is in Rd.view.common.vcList; this adds New mesh,
 * Open and Delete, and the way to Mesh nodes and Unknown nodes. A row tap opens the mesh's own page. Classic's Edit, Map and Blocked
 * devices are still Classic only.
 */
Ext.define('Rd.view.meshes.vcMeshes', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcMeshes',

    requires: [
        'Rd.store.sMeshes'
    ],

    STORE       : 'Rd.store.sMeshes',
    API         : 'cMeshes',
    COLS_KEY    : 'rd-meshes-columns-v1',
    NOUN        : ['mesh', 'meshes'],
    TITLE       : 'Mesh networks',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        nodes   : { place: 'head', text: 'Mesh nodes', icon: 'fa-sitemap',  fn: 'onNodes' },
        unknown : { place: 'head', text: 'Unknown nodes', icon: 'fa-question-circle', fn: 'onUnknown' },
        add     : { place: 'head', text: 'New mesh', icon: 'fa-plus',        fn: 'onAdd', cls: 'primary' },
        view    : { place: 'bulk', text: 'Open',     icon: 'fa-search',      fn: 'onOpen', single: true },
        edit    : { place: 'bulk', text: 'Edit',     icon: 'fa-pen',         todo: true },
        map     : { place: 'head', text: 'Map',      icon: 'fa-map-marked-alt', todo: true },
        ban     : { place: 'head', text: 'Blocked devices', icon: 'fa-ban',  todo: true },
        totals  : { skip: true },
        'delete': { place: 'bulk', text: 'Delete',   icon: 'fa-trash',       fn: 'onBulkDelete', cls: 'danger' }
    },

    headHtml: function (total) {
        var U = Rd.util.Ui;
        return '<div class="rd-crumb">' + U.esc(Rd.util.Session.cloudName || '') + '</div><h1>' + U.esc(this.TITLE) + '</h1>' +
            '<p>' + this.countHtml(total) + ' · MESHdesk networks and their nodes</p>';
    },

    /** Mesh nodes and Unknown nodes are always there (pages of their own, as Classic's tabs). */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['nodes', 'unknown'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    onNodes: function () {
        this.redirectTo(Rd.getApplication().getController('cMeshNodeLists').listHash());
    },

    onUnknown: function () {
        this.redirectTo(Rd.getApplication().getController('cUnknownNodes').listHash());
    },

    onAdd: function () {
        Rd.view.meshes.pnlMeshAdd.open(this.store);
    },

    onOpen: function () {
        var r = this.one();
        if (r) { this.redirectTo(this.api().meshHash(r.getId())); }
    },

    /** Deleting a mesh also deletes its nodes, entry and exit points (the backend's dependent tables). */
    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, sel = me.selected(), ids = me.ids(), what = me.plural(ids.length),
            nodes = sel.reduce(function (n, r) { return n + (r.get('node_count') || 0); }, 0);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b>' : what) + '? This cannot be undone.<br><br>' +
            'Its SSIDs (entry points), exit points and settings go with it' +
            (nodes ? ', and <b>' + nodes + (nodes === 1 ? ' node' : ' nodes') + '</b>: ' + (nodes === 1 ? 'it' : 'they') + ' then show up under Unknown nodes when ' + (nodes === 1 ? 'it next asks' : 'they next ask') + ' for a config.' : '.'),
            function (btn) {
                if (btn !== 'yes') { return; }
                me.api().del(ids).then(function () {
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
