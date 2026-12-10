/**
 * Permanent users CSV import drawer. The backend (permanent-users/import.json) only starts the
 * import in the background, so after the upload this follows the import lock until it is gone,
 * then shows how many users were added and how many rows failed (counted before and after).
 */
Ext.define('Rd.view.permanentUsers.vcPermanentUsersImport', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcPermanentUsersImport',

    POLL_MS     : 2000,
    MAX_WAIT_MS : 15 * 60 * 1000,

    /** The columns the backend reads, in order (ImportUsersCommand), with what each takes. */
    COLUMNS: [
        ['username', 'Required, 2 characters or more. The realm\'s suffix is added when the realm adds one'],
        ['password', 'Required, 4 characters or more'],
        ['realm', 'Name of the realm'],
        ['profile', 'Name of the profile'],
        ['personal_info_name', 'Name'],
        ['personal_info_surname', 'Surname'],
        ['optional_fields_static_ip', 'IP address'],
        ['optional_fields_site', 'Site'],
        ['optional_fields_ppsk', 'PPSK, 8 characters or more'],
        ['optional_fields_vlan', 'A VLAN number of the realm, or next_available'],
        ['optional_fields_extra_name', 'Extra name'],
        ['optional_fields_extra_value', 'Extra value'],
        ['optional_fields_auto-add-device', 'true or false'],
        ['mac_address', 'AA-BB-CC-DD-EE-FF or AA:BB:CC:DD:EE:FF'],
        ['from_date', 'YYYY-MM-DD, or now'],
        ['to_date', 'YYYY-MM-DD, or a number of months from today']
    ],

    api: function () {
        return Rd.getApplication().getController('cPermanentUsers');
    },

    failuresApi: function () {
        return Rd.getApplication().getController('cImportFailures');
    },

    /** Fresh drawer each time it opens (unless an import we started is still being followed). */
    start: function (store) {
        var me = this, U = Rd.util.Ui, S = Rd.util.Session;
        me.store = store;
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-upload"></i></div>' +
            '<div class="who"><h3>Import permanent users</h3><div class="s">From a CSV file into ' + U.esc(S.cloudName || 'this cloud') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        if (!me.bound) {
            me.bound = true;
            me.lookup('head').el.on('click', me.onClose, me, { delegate: '[data-act=close]' });
            me.bindPick();
        }
        if (me.polling) {
            return;         // Still following an import: keep showing it
        }
        me.renderHelp();
        me.setFile(null);
        me.showStatus(null);
        me.lookup('pick').setHidden(false);
        me.lookup('closeBtn').setText('Cancel');
        me.lookup('importBtn').setText('Import');
        me.checkLock();
    },

    renderHelp: function () {
        var U = Rd.util.Ui;
        this.lookup('help').setHtml(
            '<div class="rd-section-t">The CSV file</div>' +
            '<p class="rd-hint">One user per line, columns in this order and separated by commas. A first line that starts with ' +
            '<span class="mono">username</span> is skipped. Only username and password must be filled in, but keep all 16 columns in every row ' +
            '(empty between the commas, as in the sample): a shorter row fails to save.</p>' +
            '<a class="rd-btn rd-imp-sample" href="' + this.api().getUrlSampleCsv() + '" download="permanent_user.csv">' +
            '<i class="x-fa fa-download"></i> Download sample CSV</a>' +
            '<table class="rd-imp-cols">' + this.COLUMNS.map(function (c, i) {
                return '<tr><td class="num">' + (i + 1) + '</td><td class="mono">' + U.esc(c[0]) + '</td><td>' + U.esc(c[1]) + '</td></tr>';
            }).join('') + '</table>' +
            '<p class="rd-hint">The import runs on the server, row by row. Rows it cannot add are listed under Previous failures.</p>');
    },

    /** The drop zone and its (hidden) native file input. */
    bindPick: function () {
        var me = this, pick = me.lookup('pick'), el;
        pick.setHtml('<label class="rd-drop"><input type="file" accept=".csv,text/csv"><i class="x-fa fa-file-csv"></i>' +
            '<span class="t">Choose a CSV file</span><span class="s">or drop it here</span></label>');
        el = pick.el.dom;
        me.input = el.querySelector('input');
        me.input.addEventListener('change', function () { me.setFile(me.input.files[0] || null); });
        el.addEventListener('dragover', function (e) { e.preventDefault(); el.classList.add('over'); });
        el.addEventListener('dragleave', function () { el.classList.remove('over'); });
        el.addEventListener('drop', function (e) {
            e.preventDefault();
            el.classList.remove('over');
            if (e.dataTransfer.files.length) { me.setFile(e.dataTransfer.files[0]); }
        });
    },

    setFile: function (file) {
        var me = this, U = Rd.util.Ui, ok = !!file && /\.csv$/i.test(file.name), label = me.lookup('pick').el.dom.querySelector('.rd-drop');
        me.file = ok ? file : null;
        if (!file && me.input) { me.input.value = ''; }
        if (label) {
            label.classList.toggle('has', !!file);
            label.classList.toggle('bad', !!file && !ok);
            label.querySelector('.t').textContent = file ? file.name : 'Choose a CSV file';
            label.querySelector('.s').textContent = !file ? 'or drop it here' :
                ok ? U.bytes(file.size) + ' · choose another file to replace it' : 'Only .csv files can be imported';
        }
        me.lookup('importBtn').setDisabled(!me.file || me.locked);
    },

    /** An import may already be running (the backend allows one at a time). */
    checkLock: function () {
        var me = this;
        me.locked = false;
        me.lookup('busyNote').setHidden(true);
        me.failuresApi().locked().then(function (locked) {
            me.locked = locked;
            me.lookup('busyNote').setHtml('<i class="x-fa fa-hourglass-half"></i> An import is running in this system right now. ' +
                'Wait until it finishes, or see Previous failures (Clear lock) if it stopped without finishing.');
            me.lookup('busyNote').setHidden(!locked);
            me.lookup('importBtn').setDisabled(!me.file || locked);
        }, Ext.emptyFn);
    },

    showStatus: function (html, kind) {
        var st = this.lookup('status');
        st.setHidden(!html);
        st.setHtml(html || '');
        st.setUserCls(kind ? 'rd-imp-' + kind : null);
    },

    onImport: function () {
        var me = this, file = me.file;
        if (!file) { return; }
        me.lookup('importBtn').setDisabled(true);
        me.showStatus('<i class="x-fa fa-spinner fa-spin"></i> Uploading <b>' + Rd.util.Ui.esc(file.name) + '</b>…', 'busy');
        Ext.Promise.all([me.api().count(), me.failuresApi().count()]).then(function (before) {
            me.before = before;
            return me.api().importCsv(file);
        }).then(function (r) {
            me.lookup('pick').setHidden(true);
            me.showStatus('<i class="x-fa fa-spinner fa-spin"></i> <b>Importing ' + Rd.util.Ui.esc(file.name) + '</b><br>' +
                '<span class="rd-muted">' + Rd.util.Ui.esc(r.message || 'Import started in background.') +
                ' You can close this; the import carries on.</span>', 'busy');
            me.lookup('closeBtn').setText('Close');
            me.startedAt = Date.now();
            me.poll();
        }, function (err) {
            me.showStatus('<i class="x-fa fa-exclamation-circle"></i> ' + Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'The import could not start')), 'bad');
            me.lookup('importBtn').setDisabled(false);
            me.checkLock();
        });
    },

    /** Follow the import lock; done when it is gone. */
    poll: function () {
        var me = this;
        me.polling = true;
        me.failuresApi().locked().then(function (locked) {
            if (me.destroyed || !me.polling) { return; }
            if (!locked) {
                me.finish();
            } else if (Date.now() - me.startedAt > me.MAX_WAIT_MS) {
                me.polling = false;
                me.showStatus('<i class="x-fa fa-hourglass-half"></i> The import is still running after 15 minutes. Check the list later.', 'busy');
            } else {
                me.pollTimer = Ext.defer(me.poll, me.POLL_MS, me);
            }
        }, function () {
            if (!me.destroyed && me.polling) { me.pollTimer = Ext.defer(me.poll, me.POLL_MS * 2, me); }
        });
    },

    finish: function () {
        var me = this, U = Rd.util.Ui;
        Ext.Promise.all([me.api().count(), me.failuresApi().count()]).then(function (after) {
            var added = Math.max(0, after[0] - me.before[0]), failed = Math.max(0, after[1] - me.before[1]);
            me.polling = false;
            me.showStatus('<i class="x-fa ' + (failed ? 'fa-exclamation-triangle' : 'fa-check-circle') + '"></i> <b>Import finished</b><br>' +
                '<span class="rd-imp-n">' + added + '</span> ' + (added === 1 ? 'user' : 'users') + ' added · ' +
                '<span class="rd-imp-n">' + failed + '</span> ' + (failed === 1 ? 'row' : 'rows') + ' failed' +
                (failed ? '<br><a class="rd-link" data-act="failures">See what failed</a>' : ''), failed ? 'warn' : 'ok');
            me.lookup('status').el.dom.querySelectorAll('[data-act=failures]').forEach(function (a) {
                a.addEventListener('click', function () { me.onFailures(); });
            });
            me.lookup('pick').setHidden(false);
            me.setFile(null);
            me.lookup('importBtn').setText('Import another');
            if (me.store && !me.store.destroyed) { me.store.load(); }
            if (!me.getView().isVisible()) {
                U.toast('CSV import finished: ' + added + ' added, ' + failed + ' failed');
            }
        }, function () {
            me.polling = false;
            me.showStatus('<i class="x-fa fa-check-circle"></i> <b>Import finished.</b> Reload the list to see the new users.', 'ok');
        });
    },

    onFailures: function () {
        this.getView().hide();
        this.redirectTo(Rd.getApplication().getController('cImportFailures').listHash());
    },

    onClose: function () {
        this.getView().hide();
    }
});
