/**
 * PMKs of one realm. The realm of the route and the way back are in
 * Rd.view.realms.vcRealmSub; this adds the SSID picker (Classic's combo: which SSID's PMKs
 * to show), Add SSID, Rename / Delete SSID and Recalculate PMKs.
 */
Ext.define('Rd.view.realms.vcRealmPmks', {
    extend  : 'Rd.view.realms.vcRealmSub',
    alias   : 'controller.vcRealmPmks',

    requires: [
        'Rd.view.realms.vcRealmSub',
        'Rd.store.sRealmPmks'
    ],

    STORE       : 'Rd.store.sRealmPmks',
    API         : 'cRealmPmks',
    COLS_KEY    : 'rd-realm-pmks-columns-v1',
    NOUN        : ['PMK', 'PMKs'],
    TITLE       : 'PMKs',
    LABEL_FIELD : 'ppsk',
    SEARCH_FIELD: 'ppsk',
    PART_TITLE  : 'PMKs',
    PART_SUB    : 'one for each SSID and permanent user with a PPSK',

    ACTIONS: {
        back            : { place: 'head', text: 'Realms',            icon: 'fa-arrow-left',  fn: 'onBack', cls: 'ghost' },
        recalculate     : { place: 'head', text: 'Recalculate PMKs',  icon: 'fa-calculator',  fn: 'onRecalculate' },
        add             : { place: 'head', text: 'Add SSID',          icon: 'fa-plus',        fn: 'onAddSsid', cls: 'primary' },
        edit            : { skip: true },
        'delete'        : { skip: true },
        cmbRealmSsids   : { skip: true }
    },

    /** The SSIDs of the realm shown: [{ id, name }]. */
    ssidList: [],

    onRealmChange: function () {
        var me = this, sel = me.lookup('ssidSel');
        me.loadingSsids = true;
        sel.setValue(0);
        me.loadingSsids = false;
        me.store.getProxy().setExtraParam('realm_ssid_id', 0);
        me.loadSsids();
    },

    loadSsids: function (pick) {
        var me = this, sel = me.lookup('ssidSel'), realm = me.api().realm;
        return me.api().ssids().then(function (list) {
            var cur;
            if (me.destroyed || me.api().realm !== realm) { return; }
            me.ssidList = list;
            cur = pick !== undefined ? pick : sel.getValue();
            if (!list.some(function (s) { return s.id === cur; })) { cur = 0; }
            me.loadingSsids = true;
            sel.setOptions([{ text: 'All SSIDs', value: 0 }].concat(list.map(function (s) { return { text: s.name, value: s.id }; })));
            sel.setValue(cur);
            me.loadingSsids = false;
            me.setSsid(cur);
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the SSIDs'));
        });
    },

    ssid: function () {
        var id = this.lookup('ssidSel').getValue();
        return this.ssidList.filter(function (s) { return s.id === id; })[0] || null;
    },

    /** Show the PMKs of one SSID (0 = all). */
    setSsid: function (id) {
        var px = this.store.getProxy();
        this.syncSsidButtons();
        if (px.getExtraParams().realm_ssid_id !== (id || 0)) {
            px.setExtraParam('realm_ssid_id', id || 0);
            this.store.currentPage = 1;
            this.store.load();
        }
    },

    onSsidChange: function (sel, v) {
        if (!this.loadingSsids) {
            this.setSsid(v);
        }
    },

    renderActions: function (rights) {
        this.rights = rights;
        this.callParent(arguments);
        this.syncSsidButtons();
    },

    syncSsidButtons: function () {
        var r = this.rights, one = !!this.ssid(), can = function (id) { return !r || r.fallback || r.has(id); };
        this.lookup('ssidEditBtn').setHidden(!one || !can('edit'));
        this.lookup('ssidDelBtn').setHidden(!one || !can('delete'));
    },

    headHtml: function (total) {
        var html = this.callParent(arguments), n = this.ssidList.length;
        return html.replace(/<\/p>$/, ' · ' + n + ' SSID' + (n === 1 ? '' : 's') + '</p>');
    },

    onStoreLoad: function () {
        this.callParent(arguments);
        this.lookup('head').setHtml(this.headHtml(this.store.getTotalCount() || 0));
    },

    // ------------------------------------------------------------ SSIDs

    onAddSsid: function () {
        Rd.view.realms.pnlRealmSsid.open(null, this);
    },

    onEditSsid: function () {
        var s = this.ssid();
        if (s) { Rd.view.realms.pnlRealmSsid.open(s, this); }
    },

    onDelSsid: function () {
        var s = this.ssid();
        if (s) { Rd.view.realms.pnlRealmSsid.confirmDelete(s, this); }
    },

    /** An SSID was added, renamed or deleted (pick: the SSID to show next). */
    ssidsChanged: function (pick) {
        var me = this;
        me.loadSsids(pick).then(function () {
            if (!me.destroyed) { me.store.load(); }
        });
    },

    onRecalculate: function () {
        var me = this, U = Rd.util.Ui, s = me.ssid(), api = me.api();
        if (!me.ssidList.length) {
            U.toast('This realm has no SSIDs yet: add one first');
            return;
        }
        U.confirm('Recalculate PMKs', 'Work out the PMKs of ' + (s ? 'SSID <b>' + U.esc(s.name) + '</b>' : '<b>all ' + me.ssidList.length + ' SSIDs</b>') +
            ' again? They are deleted and made again from the PPSKs the permanent users of this realm have now.', function (btn) {
            if (btn !== 'yes') { return; }
            me.getView().setMasked({ xtype: 'loadmask', message: 'Recalculating…' });
            api.recalculate(s ? s.id : 0).then(function () {
                return api.pmkCount(s ? s.id : 0);
            }).then(function (n) {
                me.getView().setMasked(false);
                U.toast('Recalculated: ' + n + ' PMK' + (n === 1 ? '' : 's'));
                me.store.load();
            }, function (err) {
                me.getView().setMasked(false);
                U.toast(U.errorText(err, 'Could not recalculate'));
                me.store.load();
            });
        });
    },

    onRowTap: function () {}
});
