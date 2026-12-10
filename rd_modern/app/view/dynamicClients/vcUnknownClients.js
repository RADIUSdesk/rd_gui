/**
 * Unknown clients list. Attach (also a row tap) opens a new RADIUS client drawer that takes
 * the NAS-Identifier and Called-Station-Id; Delete forgets the unknown client (it comes back
 * when the NAS sends again).
 */
Ext.define('Rd.view.dynamicClients.vcUnknownClients', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcUnknownClients',

    requires: [
        'Rd.store.sUnknownClients'
    ],

    STORE       : 'Rd.store.sUnknownClients',
    API         : 'cUnknownClients',
    COLS_KEY    : 'rd-unknown-clients-columns-v1',
    NOUN        : ['unknown client', 'unknown clients'],
    TITLE       : 'Unknown clients',
    LABEL_FIELD : 'nasidentifier',
    SEARCH_FIELD: 'nasidentifier',

    ACTIONS: {
        back        : { place: 'head', text: 'RADIUS clients', icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        attach      : { place: 'bulk', text: 'Attach',         icon: 'fa-link',       fn: 'onAttachSel', single: true, cls: 'primary' },
        'delete'    : { place: 'bulk', text: 'Delete',         icon: 'fa-trash',      fn: 'onBulkDelete', cls: 'danger' }
    },

    init: function () {
        this.callParent(arguments);
        Ext.on('rdunknownclientschange', this.onReload, this);
    },

    destroy: function () {
        Ext.un('rdunknownclientschange', this.onReload, this);
        this.callParent();
    },

    /** "RADIUS clients" (back) is always there. */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['back'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/radius-clients">RADIUS clients</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + ' · NASes that sent requests but match no RADIUS client</p>';
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cDynamicClients').listHash());
    },

    onRowTap: function (grid, loc) {
        var me = this;
        if (!loc.record || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).up('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        if (me.api().currentRights && !me.api().currentRights.fallback && !me.api().currentRights.has('attach')) {
            return;
        }
        me.afterRowTap(function () { me.attach(loc.record); });
    },

    onAttachSel: function () {
        var r = this.one();
        if (r) { this.attach(r); }
    },

    attach: function (r) {
        var P = Rd.view.dynamicClients.pnlDynamicClient;
        P.preset = { unknown_dynamic_client_id: r.getId(), nasidentifier: r.get('nasidentifier'), calledstationid: r.get('calledstationid') };
        P.open(null, this.store);
    }
});
