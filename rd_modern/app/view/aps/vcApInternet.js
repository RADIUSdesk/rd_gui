/** Monitor › Internet speed (Rd.view.aps.pnlApInternet). */
Ext.define('Rd.view.aps.vcApInternet', {
    extend  : 'Rd.view.aps.vcApMon',
    alias   : 'controller.vcApInternet',

    requires: ['Rd.view.aps.vcApMon'],

    POLL_MS : 4000,
    POLL_MAX: 100,

    init: function () {
        var me = this;
        me.lookup('results').on('painted', function (c) { c.el.on('click', me.onResultsClick, me); }, me, { single: true });
        me.callParent();
    },

    destroy: function () {
        clearTimeout(this.pollTimer);
        this.callParent();
    },

    load: function () {
        var me = this, api = me.api(), token = {};
        me.token = token;
        me.busy(true);
        if (!me.formReady) {
            me.formReady = Ext.Promise.all([api.iperfServers(), api.iperfDefaults()]).then(function (r) {
                var d = r[1];
                if (me.destroyed) { return; }
                me.lookup('server').setOptions(r[0].map(function (s) { return { text: s.name, value: s.id }; }));
                me.lookup('server').setValue(d.server || (r[0][0] && r[0][0].id));
                me.lookup('port').setValue(d.port || 5201);
                me.lookup('protocol').setValue(d.protocol || 'tcp');
                me.lookup('duration').setValue(d.duration || 1);
                me.lookup('streams').setValue(d.streams || 1);
                me.lookup('ping').setValue(d.ping !== false);
            }, function (err) { me.formReady = null; throw err; });
        }
        Ext.Promise.all([api.iperfTests(me.apId()), me.formReady]).then(function (r) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.tests = r[0];
            me.render();
            if (!me.polling) { me.checkBusy(); }
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the speed tests', me.lookup('results'));
        });
    },

    /** Is a test waiting on the AP? Keep asking (while on screen) until it is done, then show it. */
    checkBusy: function () {
        var me = this;
        clearTimeout(me.pollTimer);
        me.api().iperfBusy(me.apId()).then(function (state) {
            if (me.destroyed) { return; }
            me.setBusy(state);
            if (state && (me.polls || 0) < me.POLL_MAX) {
                me.polling = true;
                me.pollTimer = setTimeout(function () {
                    me.polls = (me.polls || 0) + (me.getView().isVisible(true) ? 1 : 0);
                    me.checkBusy();
                }, me.POLL_MS);
            } else {
                if (me.polling) {
                    me.polling = false;
                    me.polls = 0;
                    me.load();      // The test is done: its result is in
                }
            }
        }, function () {
            if (!me.destroyed) { me.setBusy(null); }
        });
    },

    setBusy: function (state) {
        var U = Rd.util.Ui;
        this.lookup('startBtn').setDisabled(!!state);
        this.lookup('status').setHtml(!state ? '' : '<i class="x-fa fa-spinner fa-spin"></i> ' + (state === 'fetched' ?
            'The access point is running the test…' :
            'Waiting for the access point to pick up the test at its next check-in…'));
    },

    onStart: function () {
        var me = this, U = Rd.util.Ui, port = me.lookup('port');
        if (![port, me.lookup('duration'), me.lookup('streams')].every(function (f) { return f.validate(); }) || !me.lookup('server').getValue()) { return; }
        me.lookup('startBtn').disable();
        me.api().iperfStart(me.apId(), {
            server  : me.lookup('server').getValue(),
            port    : port.getValue(),
            protocol: me.lookup('protocol').getValue() || 'tcp',
            duration: me.lookup('duration').getValue(),
            streams : me.lookup('streams').getValue(),
            ping    : me.lookup('ping').getValue()
        }).then(function () {
            if (me.destroyed) { return; }
            U.toast('Test sent: it runs when the access point checks in');
            me.polls = 0;
            me.checkBusy();
        }, function (err) {
            if (me.destroyed) { return; }
            me.lookup('startBtn').enable();
            U.toast(U.errorText(err, 'Could not start the test'));
        });
    },

    render: function () {
        var me = this, U = Rd.util.Ui, A = Rd.view.aps.vcApMon, tests = me.tests || [],
            last = Ext.Array.findBy(tests, function (t) { return parseFloat(t.download_bps) || parseFloat(t.upload_bps); }),
            rtt = function (t) { var ms = (parseFloat(t.upload_mean_rtt_us) || 0) / 1000; return ms ? ms.toFixed(ms < 10 ? 1 : 0) + ' ms' : '—'; },
            failed = function (t) { return !parseFloat(t.download_bps) && !parseFloat(t.upload_bps); },
            when = function (t) { return t.created ? Ext.Date.format(new Date(t.created), 'j M Y, H:i') : ''; };
        me.lookup('kpis').setHidden(!last);
        if (last) {
            me.lookup('kpis').setHtml(A.kpisHtml([
                ['fa-arrow-down', 'Download', A.bps(last.download_bps), 'latest result · ' + U.esc(when(last))],
                ['fa-arrow-up', 'Upload', A.bps(last.upload_bps), U.esc(String(last.protocol || '').toUpperCase()) + ' to ' + U.esc(last.ip)],
                ['fa-stopwatch', 'Round trip', rtt(last), 'average while uploading']
            ]));
        }
        me.lookup('results').setHtml('<div class="rd-mon-cardh"><b>Results</b><span class="rd-muted">' + tests.length + '</span></div>' + (tests.length ? tests.map(function (t) {
            var streams = '';
            try { streams = (Ext.decode(t.meta_json, true) || {}).streams || ''; } catch (e) { /* not there */ }
            return '<div class="rd-speed-row">' +
                '<div class="w"><div>' + U.esc(when(t)) + '</div><div class="rd-muted">' + U.esc(t.ip) + ':' + U.esc(t.port) + ' · ' + U.esc(String(t.protocol || '').toUpperCase()) +
                (t.duration_seconds ? ' · ' + Math.round(parseFloat(t.duration_seconds)) + ' s' : '') + (streams ? ' · ' + streams + (streams === 1 ? ' stream' : ' streams') : '') + '</div></div>' +
                (failed(t) ? '<div class="d"><span class="rd-tag warn" title="The test ran but measured nothing: was the server reachable?">No result</span></div><div class="d"></div>' :
                '<div class="d"><span class="rd-muted">↓</span> <b>' + A.bps(t.download_bps) + '</b></div>' +
                '<div class="d"><span class="rd-muted">↑</span> <b>' + A.bps(t.upload_bps) + '</b></div>') +
                '<div class="d rd-muted" title="Average round trip while uploading">' + rtt(t) + '</div>' +
                '<button class="rd-iconbtn-raw" data-del="' + t.id + '" title="Delete this result" aria-label="Delete this result"><i class="x-fa fa-trash"></i></button></div>';
        }).join('') : '<p class="rd-muted rd-mon-none">No tests yet. Run one to see how fast this access point’s internet is.</p>'));
    },

    onResultsClick: function (e) {
        var me = this, U = Rd.util.Ui, b = e.getTarget('[data-del]'), id;
        if (!b) { return; }
        id = parseInt(b.getAttribute('data-del'), 10);
        U.confirm('Delete result', 'Delete this speed test result? This cannot be undone.', function (btn) {
            if (btn !== 'yes') { return; }
            me.api().iperfDelete([id]).then(function () {
                U.toast('Result deleted');
                me.load();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete'));
            });
        });
    }
});
