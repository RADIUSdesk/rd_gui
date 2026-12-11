/**
 * Top-ups list: New top-up (a drawer), Export CSV and Delete. A top-up has no drawer of its
 * own (the backend's edit applies it again), so a row tap selects the row.
 */
Ext.define('Rd.view.topUps.vcTopUps', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcTopUps',

    requires: [
        'Rd.store.sTopUps',
        'Rd.view.topUps.pnlTopUpAdd'
    ],

    STORE       : 'Rd.store.sTopUps',
    API         : 'cTopUps',
    COLS_KEY    : 'rd-top-ups-columns-v1',
    NOUN        : ['top-up', 'top-ups'],
    TITLE       : 'Top-ups',
    LABEL_FIELD : 'permanent_user',
    SEARCH_FIELD: 'permanent_user',

    ACTIONS: {
        csv     : { place: 'head', text: 'Export CSV',  icon: 'fa-download', fn: 'onExport' },
        add     : { place: 'head', text: 'New top-up',  icon: 'fa-plus',     fn: 'onAdd', cls: 'primary' },
        edit    : { skip: true },
        'delete': { place: 'bulk', text: 'Delete',      icon: 'fa-trash',    fn: 'onBulkDelete', cls: 'danger' }
    },

    init: function () {
        this.callParent(arguments);
        Ext.on('rdtopupschange', this.onReload, this);
    },

    destroy: function () {
        Ext.un('rdtopupschange', this.onReload, this);
        this.callParent();
    },

    headHtml: function (total) {
        return Rd.controller.cTopUps.headHtml(this.TITLE, this.countHtml(total), 'data, time or days added to permanent users', 'list');
    },

    onAdd: function () {
        Rd.view.topUps.pnlTopUpAdd.open();
    },

    /** No drawer: a row tap selects the row (or clears it). */
    onRowTap: function (grid, loc) {
        var me = this, rec = loc.record, sel;
        if (!rec || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).up('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        me.afterRowTap(function () {
            sel = me.lookup('grid').getSelectable();
            if (sel.isRowSelected(rec)) {
                sel.deselect(rec);
            } else {
                sel.select(rec, true);
            }
        });
    },

    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1],
            'Delete ' + what + '? This cannot be undone.<br><br>Only the record goes: the data, time or days ' +
            (ids.length === 1 ? 'it' : 'they') + ' added stay with the user.',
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
