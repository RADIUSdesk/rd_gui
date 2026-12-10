/**
 * CSV import failures list. Shared list behaviour is in Rd.view.common.vcList; this adds the
 * Type filter, Classic's Clear report / Clear lock, the details of a row, and the way back.
 */
Ext.define('Rd.view.permanentUsers.vcImportFailures', {
    extend  : 'Rd.view.common.vcList',
    alias   : 'controller.vcImportFailures',

    requires: [
        'Rd.store.sImportFailures'
    ],

    STORE       : 'Rd.store.sImportFailures',
    API         : 'cImportFailures',
    COLS_KEY    : 'rd-importfailures-columns-v1',
    NOUN        : ['failure', 'failures'],
    TITLE       : 'CSV import failures',
    LABEL_FIELD : 'identifier',
    SEARCH_FIELD: 'identifier',

    ACTIONS: {
        back        : { place: 'head', text: 'Permanent users', icon: 'fa-arrow-left', fn: 'onBack', cls: 'ghost' },
        clear_lock  : { place: 'head', text: 'Clear lock',      icon: 'fa-unlock',     fn: 'onClearLock' },
        delete      : { place: 'head', text: 'Clear report',    icon: 'fa-trash',      fn: 'onClearReport', cls: 'danger' }
    },

    /** "Permanent users" (back) is always there; Clear lock only matters while an import runs. */
    renderActions: function (rights) {
        var me = this;
        if (rights) {
            var ids = ['back'].concat(rights.ids);
            rights = Ext.apply({}, { ids: ids, has: function (id) { return ids.indexOf(id) !== -1; } }, rights);
        }
        me.callParent([rights]);
        me.refreshLock();
    },

    refreshLock: function () {
        var me = this, btn = me.lookup('headActions').down('#act_clear_lock');
        if (!btn) { return; }
        btn.setDisabled(true);
        btn.setTooltip('No import is running');
        me.api().locked().then(function (locked) {
            if (btn.destroyed) { return; }
            btn.setDisabled(!locked);
            btn.setTooltip(locked ? 'An import is running (or stopped without finishing)' : 'No import is running');
        }, Ext.emptyFn);
    },

    onStoreLoad: function () {
        this.callParent(arguments);
        this.refreshLock();
    },

    headHtml: function (total) {
        var U = Rd.util.Ui, S = Rd.util.Session;
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/users">Permanent users</a></div>' +
            '<h1>' + U.esc(this.TITLE) + '</h1><p>' + this.countHtml(total) + '</p>';
    },

    toolbarFilters: function () {
        var t = this.selValue('fType');
        return t ? [{ id: 'error_type', property: 'error_type', operator: 'like', value: t }] : [];
    },

    clearToolbar: function () {
        this.lookup('fType').setValue('');
    },

    /** Classic's row expander: the errors and the row as it was read. */
    onRowTap: function (grid, loc) {
        var me = this, r = loc.record, U = Rd.util.Ui, G = Rd.view.permanentUsers.gridImportFailures, lines, html, dlg;
        if (!r) { return; }
        me.afterRowTap(function () {
            lines = G.errorLines(r.get('error_message'));
            html = '<div class="rd-impdetail"><div class="rd-section-t">Errors</div>' +
                (lines.length ? '<ul>' + lines.map(function (l) { return '<li><b>' + U.esc(l.field) + '</b>: ' + U.esc(l.msg) + '</li>'; }).join('') + '</ul>' :
                    '<p class="rd-muted">' + (r.get('error_type') === 'exception' ? 'The row passed the checks but could not be saved. The backend does not keep the reason; a common cause is a row with fewer than 16 columns (see the sample CSV).' : 'None recorded.') + '</p>') +
                '<div class="rd-section-t">Row as read</div><table class="rd-imp-cols">' + G.payloadPairs(r.get('payload')).map(function (x) {
                    return '<tr><td class="mono">' + U.esc(x.k) + '</td><td class="mono">' + U.esc(x.v) + '</td></tr>';
                }).join('') + '</table></div>';
            dlg = Ext.create('Ext.Dialog', {
                cls         : 'rd-dialog',
                title       : 'CSV row ' + r.get('csv_row') + (r.get('identifier') ? ' · ' + r.get('identifier') : ''),
                width       : 520,
                maxHeight   : '80%',
                scrollable  : true,
                closable    : true,
                alwaysOnTop : true,
                html        : html,
                buttons     : [{ text: 'Close', cls: 'rd-btn', handler: function () { dlg.destroy(); } }]
            });
            dlg.show();
        });
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cPermanentUsers').listHash());
    },

    onClearReport: function () {
        var me = this;
        Rd.util.Ui.confirm('Clear report', 'Remove every CSV import failure of Permanent users in ' + Rd.util.Ui.esc(Rd.util.Session.cloudName || 'this cloud') + '? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().clear().then(function () {
                Rd.util.Ui.toast('Report cleared');
                me.onReload();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not clear the report'));
            });
        });
    },

    onClearLock: function () {
        var me = this;
        Rd.util.Ui.confirm('Clear lock', 'The lock usually means an import is still running in the background.<br>Removing it can break that import. Only do this when an import stopped without finishing.<br><br>Clear the lock?', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().clearLock().then(function () {
                Rd.util.Ui.toast('Lock cleared');
                me.refreshLock();
            }, function (err) {
                Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not clear the lock'));
            });
        });
    }
});
