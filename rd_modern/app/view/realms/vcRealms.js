/**
 * Realms list. The shared list behaviour (filters, chips, columns, paging, rights-based
 * actions) is in Rd.view.common.vcList; this adds New realm, Edit, Graphs and a Delete that
 * first counts what goes with the realms (their users, vouchers and BYOD devices).
 * Logo, VLANs, PMKs and Passpoint are still Classic only (shown as not ported).
 */
Ext.define('Rd.view.realms.vcRealms', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcRealms',

    requires: [
        'Rd.store.sRealms'
    ],

    STORE       : 'Rd.store.sRealms',
    API         : 'cRealms',
    COLS_KEY    : 'rd-realms-columns-v1',
    NOUN        : ['realm', 'realms'],
    TITLE       : 'Realms',
    LABEL_FIELD : 'name',
    SEARCH_FIELD: 'name',

    ACTIONS: {
        csv         : { place: 'head', text: 'Export CSV',  icon: 'fa-download',  fn: 'onExport' },
        add         : { place: 'head', text: 'New realm',   icon: 'fa-plus',      fn: 'onAdd', cls: 'primary' },
        edit        : { place: 'bulk', text: 'Edit',        icon: 'fa-pen',       fn: 'onEditSel', single: true },
        graph       : { place: 'bulk', text: 'Graphs',      icon: 'fa-chart-bar', fn: 'onGraph', single: true },
        logo        : { place: 'bulk', text: 'Edit logo',   icon: 'fa-camera',    todo: true },
        vlans       : { place: 'bulk', text: 'VLANs',       icon: 'fa-tag',       fn: 'onVlans', single: true },
        pmks        : { place: 'bulk', text: 'PMKs',        icon: 'fa-lock',      fn: 'onPmks', single: true },
        passpoint   : { place: 'bulk', text: 'Passpoint',   icon: 'fa-wifi',      fn: 'onPasspoint', single: true },
        'delete'    : { place: 'bulk', text: 'Delete',      icon: 'fa-trash',     fn: 'onBulkDelete', cls: 'danger' }
    },

    onAdd: function () {
        Rd.view.realms.pnlRealm.open(null, this.store);
    },

    /** Classic's Graphs (and its name link): usage of the realm, in a drawer over the list. */
    /** Classic's VLANs (a "VLANs For <realm>" tab): the realm's VLANs page. */
    onVlans: function () {
        var r = this.one();
        if (r) { this.redirectTo(Rd.getApplication().getController('cRealmVlans').listHash(r.getId())); }
    },

    /** Classic's PMKs (a "PMKs For <realm>" tab): the realm's PMKs page. */
    onPmks: function () {
        var r = this.one();
        if (r) { this.redirectTo(Rd.getApplication().getController('cRealmPmks').listHash(r.getId())); }
    },

    /** Classic's Passpoint (an "HS2.0 profile for <realm>" tab): the realm's Passpoint page. */
    onPasspoint: function () {
        var r = this.one();
        if (r) { this.redirectTo(Rd.getApplication().getController('cRealmPasspoint').listHash(r.getId())); }
    },

    onGraph: function () {
        var r = this.one();
        if (r) {
            Rd.view.common.pnlUsageSheet.open({ graphType: 'realm', item: r.getId(), title: r.get('name'), sub: 'Realm · usage', icon: 'realm', mono: false });
        }
    },

    /**
     * The backend deletes a realm together with its permanent users, vouchers and BYOD
     * devices (and its VLANs, PMKs, SSIDs, admins): count those first and say so.
     */
    onBulkDelete: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), sel = me.selected(), ids, what, view = me.getView();
        if (!sel.length) { return; }
        ids = sel.map(function (r) { return r.getId(); });
        what = me.plural(ids.length);
        view.setMasked({ xtype: 'loadmask', message: 'Counting users…' });
        api.countsFor(ids).then(function (map) {
            var msg, lost = [], unknown = false;
            view.setMasked(false);
            sel.forEach(function (r) {
                var c = map[r.getId()], t = api.countsText(c);
                if (!c || c.users === null || c.vouchers === null || c.devices === null) { unknown = true; }
                if (t) { lost.push('<b>' + U.esc(r.get('name')) + '</b>: ' + t); }
            });
            msg = 'Delete ' + (ids.length === 1 ? '<b>' + U.esc(sel[0].get('name')) + '</b>' : what) + '? This cannot be undone.';
            if (lost.length) {
                msg += '<br><br><b>This also deletes</b> ' + (ids.length === 1 ? lost[0].replace(/^<b>.*?<\/b>: /, '') : '<br>' + lost.join('<br>')) +
                    '. They belong to the realm, so they go with it.';
            } else if (!unknown) {
                msg += '<br><br>No permanent users, vouchers or BYOD devices use ' + (ids.length === 1 ? 'it' : 'them') + '.';
            }
            if (unknown) {
                msg += '<br><br>Could not count all the users and vouchers: any that belong to ' + (ids.length === 1 ? 'it' : 'them') + ' are deleted too.';
            }
            msg += '<br><br>The VLANs, PMKs and Passpoint settings of ' + (ids.length === 1 ? 'the realm' : 'these realms') + ' are deleted as well.';
            U.confirm('Delete ' + me.NOUN[ids.length === 1 ? 0 : 1], msg, function (btn) {
                if (btn !== 'yes') { return; }
                api.del(ids).then(function () {
                    U.toast('Deleted ' + what);
                    api.changed();
                    me.onClearSelection();
                    me.store.load();
                }, function (err) {
                    U.toast(U.errorText(err, 'Could not delete'));
                    me.store.load();
                });
            });
        }, function (err) {
            view.setMasked(false);
            U.toast(U.errorText(err, 'Could not check the realm'));
        });
    }
});
