/**
 * APs CSV upload drawer. ap-profile-ap-import adds the rows it can and skips the rest; since
 * rd_cake5 backend-round it says which (data.added / data.skipped, with line and reason). With an
 * older backend this counts the profile's APs before and after instead.
 */
Ext.define('Rd.view.aps.vcApImport', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcApImport',

    /** The columns the backend reads, in order (ApProfilesController::apProfileApImport). */
    COLUMNS: [
        ['name', 'Required'],
        ['description', ''],
        ['hardware_model', 'Required: the firmware ID of an AP model, like cudy_x6_2'],
        ['mac-address', 'Required: AA-BB-CC-DD-EE-FF, not yet in use'],
        ['2.4G SSID', 'Name for the 2.4 GHz SSID the profile has for chosen APs only'],
        ['2.4G key', 'Its key (8 characters or more, WPA2 personal SSIDs)'],
        ['5G SSID', 'Same, 5 GHz'],
        ['5G key', ''],
        ['2.4G radio', 'on or off'],
        ['5G radio', 'on or off'],
        ['2.4G channel', 'auto or a channel'],
        ['5G channel', 'auto or a channel'],
        ['2.4G power', 'dBm'],
        ['5G power', 'dBm'],
        ['2.4G width', 'MHz, like 20'],
        ['5G width', 'MHz, like 80']
    ],

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    start: function (store) {
        var me = this, U = Rd.util.Ui, S = Rd.util.Session, f = me.lookup('profile');
        me.store = store;
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-upload"></i></div>' +
            '<div class="who"><h3>Upload a CSV list</h3><div class="s">Access points from a CSV file, into an AP profile of ' + U.esc(S.cloudName || 'this cloud') + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        if (!me.bound) {
            me.bound = true;
            me.lookup('head').el.on('click', me.onClose, me, { delegate: '[data-act=close]' });
            me.bindPick();
        }
        if (me.busy) { return; }
        me.renderHelp();
        me.setFile(null);
        me.showStatus(null);
        me.lookup('closeBtn').setText('Cancel');
        me.lookup('importBtn').setText('Upload');
        f.setError(null);
        Rd.getApplication().getController('cUnknownNodes').apProfiles().then(function (list) {
            if (me.destroyed) { return; }
            var keep = f.getValue();
            f.getStore().setData(list);
            f.setPlaceholder(list.length ? 'Pick an AP profile' : 'This cloud has no AP profile yet');
            if (list.length === 1) { f.setValue(list[0].id); } else if (keep) { f.setValue(keep); }
            me.sync();
        }, function (err) {
            U.toast(U.errorText(err, 'Could not load the AP profiles'));
        });
    },

    renderHelp: function () {
        var U = Rd.util.Ui;
        this.lookup('help').setHtml(
            '<div class="rd-section-t">The CSV file</div>' +
            '<p class="rd-hint">One access point a line, columns in this order, separated by commas. Only the first four are needed; ' +
            'the others override the SSID names and radios of that access point. Rows without a known model or a valid MAC address (like the heading) are skipped.</p>' +
            '<a class="rd-btn rd-imp-sample" href="' + this.api().getUrlSampleCsv() + '" download="ap.csv"><i class="x-fa fa-download"></i> Download sample CSV</a>' +
            '<table class="rd-imp-cols">' + this.COLUMNS.map(function (c, i) {
                return '<tr><td class="num">' + (i + 1) + '</td><td class="mono">' + U.esc(c[0]) + '</td><td>' + U.esc(c[1]) + '</td></tr>';
            }).join('') + '</table>');
    },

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
                ok ? U.bytes(file.size) + ' · choose another file to replace it' : 'Only .csv files can be uploaded';
        }
        me.sync();
    },

    onProfile: function () {
        this.lookup('profile').setError(null);
        this.sync();
    },

    sync: function () {
        this.lookup('importBtn').setDisabled(!this.file || !this.lookup('profile').getSelection() || this.busy);
    },

    showStatus: function (html, kind) {
        var st = this.lookup('status');
        st.setHidden(!html);
        st.setHtml(html || '');
        st.setUserCls(kind ? 'rd-imp-' + kind : null);
    },

    /** Lines that look like an AP (a name and a MAC), to say how many were skipped. */
    countRows: function (file) {
        return new Ext.Promise(function (resolve) {
            var r = new FileReader();
            r.onload = function () {
                resolve(String(r.result || '').split(/\r?\n/).filter(function (l) {
                    var c = l.split(',');
                    return c.length >= 4 && /^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(String(c[3]).trim());
                }).length);
            };
            r.onerror = function () { resolve(null); };
            r.readAsText(file);
        });
    },

    onImport: function () {
        var me = this, U = Rd.util.Ui, P = Rd.getApplication().getController('cApProfiles'), file = me.file, prof = me.lookup('profile').getSelection(), before, rows;
        if (!file || !prof) { return; }
        me.busy = true;
        me.sync();
        me.showStatus('<i class="x-fa fa-spinner fa-spin"></i> Uploading <b>' + U.esc(file.name) + '</b> into ' + U.esc(prof.get('name')) + '…', 'busy');
        Ext.Promise.all([P.aps(prof.get('id')), me.countRows(file)]).then(function (r) {
            before = r[0].length;
            rows = r[1];
            return me.api().importCsv(prof.get('id'), file);
        }).then(function (j) {
            var d = j && j.data;
            if (d && Ext.isArray(d.added) && Ext.isArray(d.skipped)) { return d; }    // The backend's own report
            return P.aps(prof.get('id')).then(function (after) {
                return { count: Math.max(0, after.length - before) };
            });
        }).then(function (rep) {
            var report = !!rep.added,
                // The heading line is skipped too: leave lines without a MAC out of the report
                skippedRows = report ? rep.skipped.filter(function (s) { return /^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(String(s.mac || '').trim()); }) : null,
                added = report ? rep.added.length : rep.count,
                skipped = report ? skippedRows.length : (rows === null ? null : Math.max(0, rows - added)),
                why = report ? skippedRows.slice(0, 5).map(function (s) {
                    return '<br><span class="rd-muted">Line ' + s.line + ' (' + U.esc(s.mac) + '): ' + U.esc(s.reason || 'skipped') + '</span>';
                }).join('') + (skippedRows.length > 5 ? '<br><span class="rd-muted">and ' + (skippedRows.length - 5) + ' more</span>' : '') : '';
            me.busy = false;
            me.showStatus('<i class="x-fa ' + (skipped ? 'fa-exclamation-triangle' : 'fa-check-circle') + '"></i> <b>Uploaded</b><br>' +
                '<span class="rd-imp-n">' + added + '</span> ' + (added === 1 ? 'access point' : 'access points') + ' added to ' + U.esc(prof.get('name')) +
                (skipped ? ' · <span class="rd-imp-n">' + skipped + '</span> ' + (skipped === 1 ? 'row' : 'rows') + ' skipped' + (report ? '' : ' (unknown model, or the MAC address is already in use)') : '') +
                why +
                '<br><span class="rd-muted">They get their settings the next time they ask.</span>', skipped ? 'warn' : 'ok');
            me.setFile(null);
            me.lookup('closeBtn').setText('Close');
            me.lookup('importBtn').setText('Upload another');
            if (me.store && !me.store.destroyed) { me.store.load(); }
        }, function (err) {
            me.busy = false;
            me.showStatus('<i class="x-fa fa-exclamation-circle"></i> ' + U.esc(U.errorText(err, 'The upload failed')), 'bad');
            me.sync();
        });
    },

    onClose: function () {
        this.getView().hide();
    }
});
