/**
 * Activity monitor (accounting sessions). Shared list behaviour is in Rd.view.common.vcList;
 * this adds Classic's toolbar (Online now / All sessions, time zone, More info), the totals
 * in the heading, and the session actions (disconnect, close stale sessions).
 */
Ext.define('Rd.view.activityMonitor.vcActivityMonitor', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcActivityMonitor',

    requires: [
        'Rd.store.sRadaccts'
    ],

    STORE       : 'Rd.store.sRadaccts',
    API         : 'cActivityMonitor',
    COLS_KEY    : 'rd-activity-columns-v1',
    NOUN        : ['session', 'sessions'],
    TITLE       : 'Activity monitor',
    LABEL_FIELD : 'username',
    SEARCH_FIELD: 'username',

    ONLINE_TIP  : 'Only for sessions that are online: switch to Online now',

    ACTIONS: {
        auth        : { place: 'head', text: 'Authentication data', icon: 'fa-key',      fn: 'onAuthData' },
        csv         : { place: 'head', text: 'Export CSV',          icon: 'fa-download', fn: 'onExport' },
        kick        : { place: 'bulk', text: 'Disconnect',          icon: 'fa-power-off', fn: 'onKick', cls: 'danger', online: true },
        close       : { place: 'bulk', text: 'Close session',       icon: 'fa-times-circle', fn: 'onClose', online: true },
        graph       : { place: 'bulk', text: 'Graphs',              icon: 'fa-chart-bar', fn: 'onGraph', single: true },
        // Classic toolbar items that are toolbar controls here, or the totals (in the heading)
        connected   : { skip: true },
        cmbTimezone : { skip: true },
        btnInfo     : { skip: true },
        totals      : { skip: true }
    },

    /** Times in the user's own timezone to start with (as Classic's toolbar does). */
    onStoreCreated: function (store) {
        store.getProxy().setExtraParam('timezone_id', Rd.util.Session.timezoneId());
    },

    init: function () {
        var me = this;
        me.callParent();
        // Username and MAC cells open their usage graph (as clicking them does in Classic)
        me.lookup('grid').el.on('click', function (e, t) {
            var kind = t.getAttribute('data-graph'), item = t.getAttribute('data-item');
            e.stopEvent();
            // Not when the click was selecting the text (drag or double click), to copy it
            me.afterRowTap(function () {
                me.openGraph(kind, item);
            });
        }, null, { delegate: '[data-graph]' });
        me.api().loadTimezones().then(function (items) {
            var f = me.lookup('fTz');
            if (me.destroyed || !f) { return; }
            f.getStore().setData(items);
            f.setValue(me.store.getProxy().getExtraParams().timezone_id);
        });
    },

    /** "Authentication data" is always there (Classic shows the tab to everyone who sees this page). */
    renderActions: function (rights) {
        if (rights) {
            var ids = ['auth'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        this.callParent([rights]);
    },

    online: function () {
        return this.lookup('fWhen').getValue() !== 'all';
    },

    // ------------------------------------------------------------ Heading with the totals

    headHtml: function (total) {
        var me = this, U = Rd.util.Ui, raw = me.store.getProxy().getReader().rawData || {},
            out = '<div class="rd-crumb">' + U.esc(Rd.util.Session.cloudName || '') + '</div><h1>' + U.esc(me.TITLE) + '</h1><p>' +
                me.countHtml(total) + (me.online() ? ' online' : '');
        // The backend adds the data totals for online sessions only (as in Classic)
        if (raw.metaData && raw.metaData.activeData) {
            out += '<span class="rd-totals">' +
                '<span title="Data in"><i class="x-fa fa-arrow-down"></i> <span class="num">' + U.bytes(raw.totalIn) + '</span></span>' +
                '<span title="Data out"><i class="x-fa fa-arrow-up"></i> <span class="num">' + U.bytes(raw.totalOut) + '</span></span>' +
                '<span title="Total"><i class="x-fa fa-exchange-alt"></i> <span class="num">' + U.bytes(raw.totalInOut) + '</span></span></span>';
        }
        return out + '</p>';
    },

    // ------------------------------------------------------------ Toolbar

    toolbarFilters: function () {
        var realm = this.selValue('fRealm');
        return realm ? [{ id: 'realm', property: 'realm', operator: 'like', value: realm }] : [];
    },

    clearToolbar: function () {
        this.lookup('fRealm').setValue('');
    },

    fillLookups: function (lk) {
        this.fillRealmSelect(this.lookup('fRealm'), lk.realms);
    },

    onCloudReset: function () {
        this.lookup('fRealm').setValue('');
    },

    onWhenChange: function () {
        var me = this, on = me.online(), more = me.lookup('moreInfo');
        me.store.getProxy().setExtraParam('only_connected', on);
        // More info is for online sessions only (the backend ignores it otherwise)
        more.setDisabled(!on);
        if (!on && more.getPressed()) {
            more.setPressed(false);     // onMoreInfo reloads
            return;
        }
        me.onClearSelection();
        me.applyFilters();
    },

    onTzChange: function (f, rec) {
        if (rec) {
            this.store.getProxy().setExtraParam('timezone_id', rec.get('id'));
            this.store.load();
        }
    },

    /** Classic's "Include more info": the Permanent user columns come and go with it. */
    onMoreInfo: function (btn, on) {
        var me = this, G = Rd.view.activityMonitor.gridRadaccts;
        me.store.getProxy().setExtraParam('extra_info', !!on);
        me.colRestoring = true;
        G.PU_COLUMNS.forEach(function (k) {
            var c = me.columnOf(k);
            if (c) {
                c.setHideable(!!on);
                c.setHidden(!on);
            }
            if (!on) {
                delete me.colFilters[k];    // The backend only filters these with More info on
            }
        });
        me.colRestoring = false;
        me.applyFilters();
    },

    // ------------------------------------------------------------ Rows & selection

    /**
     * No drawer for a session: a tap adds the row to the selection or takes it out (for
     * Disconnect / Close). The grid's own tap handling clears the selection silently, so
     * this starts from the last known selection.
     * Links in a cell (the Permanent user) still work.
     */
    onRowTap: function (grid, loc) {
        var me = this, sm = grid.getSelectable(), rec = loc.record, prev = (me.lastSel || []).slice(),
            apply = function (list) {
                if (grid.destroyed) { return; }
                list = list.filter(function (r) { return r.store; });
                if (list.length) {
                    sm.select(list, false);
                } else {
                    sm.deselectAll();
                }
                me.onSelectionChange();
            };
        if (!rec || (loc.column && loc.column.isSelectionColumn) ||
            (loc.event && Ext.fly(loc.event.target).findParent('.x-selectioncolumn,.x-checkcell,.x-selection-column,.x-checkbox-el', 6))) {
            return;
        }
        // Put back what the grid's own click handling cleared (without telling anyone)
        Ext.defer(apply, 1, null, [prev]);
        // A link in the row (usage graph, permanent user) leaves the selection as it was
        if (loc.event && Ext.fly(loc.event.target).findParent('a', 4)) {
            return;
        }
        // Then toggle this row, unless the click was selecting text (vcList.afterRowTap)
        me.afterRowTap(function () {
            var cur = (me.lastSel || []).slice(), k = cur.indexOf(rec);
            if (k === -1) { cur.push(rec); } else { cur.splice(k, 1); }
            apply(cur);
        });
    },

    onSelectionChange: function () {
        var me = this, on = me.online();
        me.lastSel = me.selected().slice();
        me.callParent();
        me.lookup('bulkActions').items.each(function (b) {
            var a = me.ACTIONS[String(b.getItemId()).replace(/^act_/, '')];
            if (a && a.online) {
                b.setDisabled(!on);
                b.setTooltip(on ? null : me.ONLINE_TIP);
            }
        });
    },

    // ------------------------------------------------------------ Actions

    /** Classic's Graphs: the usage of the selected session's user. */
    onGraph: function () {
        var r = this.one();
        if (r) {
            this.openGraph('user', r.get('username'));
        }
    },

    /** kind 'user': usage of that username (Classic's activity_viewer); 'device': of that MAC. */
    openGraph: function (kind, item) {
        if (!item) { return; }
        Rd.view.common.pnlUsageSheet.open(kind === 'device' ?
            { graphType: 'device', item: item, title: item, sub: 'Device · usage', icon: 'pulse', mono: true } :
            { graphType: 'activity_viewer', item: item, title: item, sub: 'Usage', icon: 'users', mono: true });
    },

    onAuthData: function () {
        this.redirectTo(Rd.getApplication().getController('cAuthData').listHash());
    },

    /** Classic's "Kick user off": the backend sends a disconnect (CoA / API) to the NAS. */
    onKick: function () {
        var me = this, ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        Rd.util.Ui.confirm('Disconnect', 'Disconnect ' + what + '? The user is taken offline.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().kick(ids).then(function (r) {
                var d = r.data || {};
                Rd.util.Ui.toast(d.message ? (d.title ? d.title + ': ' : '') + d.message : 'Disconnect sent');
                me.onClearSelection();
                me.store.load();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not disconnect'));
            });
        });
    },

    /** Classic's "Close session": marks stale sessions as ended (does not contact the NAS). */
    onClose: function () {
        var me = this, ids = me.ids(), what = me.plural(ids.length);
        if (!ids.length) { return; }
        Rd.util.Ui.confirm('Close stale sessions', 'Mark ' + what + ' as ended?<br>Only do this for stale sessions: it does not<br>' +
            'disconnect anyone, it only stops them being listed as online.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().closeSessions(ids).then(function () {
                Rd.util.Ui.toast('Closed ' + what);
                me.onClearSelection();
                me.store.load();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not close the sessions'));
                me.store.load();
            });
        });
    }
});
