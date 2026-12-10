/**
 * Profile components list. The shared list behaviour (filters, chips, columns, paging,
 * rights-based actions) is in Rd.view.common.vcList; this adds New component, Edit and a
 * Delete that says which profiles lose the component, and keeps the "Used by" column filled.
 */
Ext.define('Rd.view.profileComponents.vcProfileComponents', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcProfileComponents',

    requires: [
        'Rd.store.sProfileComponents'
    ],

    STORE       : 'Rd.store.sProfileComponents',
    API         : 'cProfileComponents',
    COLS_KEY    : 'rd-profile-components-columns-v1',
    NOUN        : ['profile component', 'profile components'],
    TITLE       : 'Profile components',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        add                 : { place: 'head', text: 'New component', icon: 'fa-plus',  fn: 'onAdd', cls: 'primary' },
        edit                : { place: 'bulk', text: 'Edit',          icon: 'fa-pen',   fn: 'onEditSel', single: true },
        'delete'            : { place: 'bulk', text: 'Delete',        icon: 'fa-trash', fn: 'onBulkDelete', cls: 'danger' },
        // Classic's component picker above its list: the search box does that here
        cmbProfileComponent : { skip: true }
    },

    onStoreLoad: function () {
        var me = this, G = Rd.view.profileComponents.gridProfileComponents;
        me.callParent(arguments);
        me.api().loadUsage().then(function (map) {
            if (me.destroyed) { return; }
            G.usage = map;
            me.lookup('grid').refresh();
        }, function () {
            G.usage = {};
            if (!me.destroyed) { me.lookup('grid').refresh(); }
        });
    },

    onAdd: function () {
        Rd.view.profileComponents.pnlProfileComponent.open(null, this.store);
    },

    /**
     * As the shared delete, but names the profiles that use the components: the backend
     * deletes the component and its attributes, but the profiles keep a link to the name,
     * which then sets nothing. Like Classic, only root may delete system wide components.
     */
    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), usage = Rd.view.profileComponents.gridProfileComponents.usage || {},
            sel = me.selected(), sys, ok, used, owned, what, msg;
        if (!sel.length) { return; }
        sys = sel.filter(function (r) { return r.get('for_system'); });
        ok = api.isRoot() ? sel : sel.filter(function (r) { return !r.get('for_system'); });
        if (!ok.length) {
            U.toast('Only root can delete system wide profile components');
            return;
        }
        what = me.plural(ok.length);
        used = ok.filter(function (r) { return (usage[r.get('name')] || []).length; });
        owned = ok.filter(function (r) { return api.ownedBy(r.get('name')); });
        msg = 'Delete ' + what + ' and ' + (ok.length === 1 ? 'its' : 'all their') + ' attributes? This cannot be undone.';
        if (ok.length < sel.length) {
            msg += '<br><br>' + (sel.length - ok.length) + ' system wide ' + me.NOUN[sel.length - ok.length === 1 ? 0 : 1] + ' will be left alone: only root can delete those.';
        } else if (sys.length) {
            msg += '<br><br><b>' + (sys.length === 1 ? 'One is' : sys.length + ' are') + ' system wide</b>: every cloud loses ' + (sys.length === 1 ? 'it' : 'them') + '.';
        }
        if (used.length) {
            msg += '<br><br><b>In use:</b> ' + used.map(function (r) {
                return U.esc(r.get('name')) + ' (by ' + usage[r.get('name')].map(function (p) { return U.esc(p.name); }).join(', ') + ')';
            }).join('; ') + '. Those profiles keep a link to the name: it sets nothing, until a component with that name is made again.';
        }
        if (owned.length) {
            msg += '<br><br>' + owned.map(function (r) { return U.esc(r.get('name')); }).join(', ') + ' ' + (owned.length === 1 ? 'is' : 'are') +
                ' kept by a profile editor: that profile loses its limits until it is saved again.';
        }
        U.confirm('Delete ' + me.NOUN[1], msg, function (btn) {
            if (btn !== 'yes') { return; }
            api.del(ok.map(function (r) { return r.getId(); })).then(function () {
                U.toast('Deleted ' + what);
                api.changed();
                me.onClearSelection();
                me.store.load();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete'));
                me.store.load();
            });
        });
    }
});
