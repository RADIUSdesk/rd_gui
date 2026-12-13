/**
 * What the Monitor screens of a mesh share (SSID ↔ Device, Node ↔ Device, Node ↔ Nodes, Nodes):
 *
 *  - one time span (1 hour, 24 hours, 7 days) for all of them, kept in the browser, so a span
 *    picked on one screen is the span of the next (Classic had a span per tab, reset each visit);
 *  - the toolbar (title, extra fields, span, auto reload info, reload menu);
 *  - signal, rate and data formatting, so every screen reads the same way;
 *  - the stacked data bar chart and its theme colours.
 */
Ext.define('Rd.view.meshes.MeshMonitor', {
    statics: {
        SPAN_KEY    : 'rd-mesh-span',
        SPANS       : [['hour', '1 hour'], ['day', '24 hours'], ['week', '7 days']],

        span: function () {
            var v = null;
            try { v = localStorage.getItem(this.SPAN_KEY); } catch (e) { /* private mode */ }
            return ['hour', 'day', 'week'].indexOf(v) !== -1 ? v : 'day';      // A day says more than Classic's hour
        },

        setSpan: function (v) {
            try { localStorage.setItem(this.SPAN_KEY, v); } catch (e) { /* private mode */ }
        },

        spanText: function (v) {
            return { hour: 'the last hour', day: 'the last 24 hours', week: 'the last 7 days' }[v || this.span()];
        },

        /** The toolbar of a monitor screen: title, then `extra` items, then span (unless noSpan) and reload. */
        toolbar: function (title, extra, noSpan) {
            return {
                xtype   : 'container',
                cls     : 'rd-toolbar rd-mon-bar',
                layout  : { type: 'hbox', align: 'center', wrap: true },
                items   : [{
                    xtype       : 'component',
                    reference   : 'title',
                    cls         : 'rd-topo-title',
                    html        : '<b>' + Rd.util.Ui.esc(title) + '</b>'
                }].concat(extra || [], [{
                    xtype       : 'component',
                    flex        : 1
                }, {
                    xtype       : 'segmentedbutton',
                    reference   : 'spanSeg',
                    cls         : 'rd-seg',
                    hidden      : !!noSpan,
                    allowDepress: false,
                    items       : this.SPANS.map(function (s) { return { text: s[1], value: s[0] }; }),
                    listeners   : { change: 'onSpanChange' }
                }, {
                    xtype       : 'component',
                    reference   : 'autoInfo',
                    cls         : 'rd-autoinfo',
                    hidden      : true
                }, {
                    xtype       : 'button',
                    reference   : 'autoBtn',
                    cls         : 'rd-iconbtn rd-autobtn',
                    iconCls     : 'x-fa fa-clock',
                    tooltip     : 'Auto reload',
                    arrow       : true
                }, {
                    xtype       : 'button',
                    reference   : 'reloadBtn',
                    cls         : 'rd-iconbtn',
                    iconCls     : 'x-fa fa-sync-alt',
                    tooltip     : 'Reload',
                    handler     : 'onReload'
                }])
            };
        },

        // ------------------------------------------------------------ Formatting

        /**
         * Signal quality of a dBm value: [class, word]. 0 or nothing is no reading (the backend
         * sends 0 when a station gave none).
         */
        quality: function (dbm) {
            dbm = parseFloat(dbm);
            if (!dbm) { return ['none', 'No reading']; }
            if (dbm >= -60) { return ['good', 'Good']; }
            if (dbm >= -70) { return ['fair', 'Fair']; }
            if (dbm >= -80) { return ['weak', 'Weak']; }
            return ['poor', 'Poor'];
        },

        /** Four signal bars and the dBm, coloured by quality; avg adds "avg -62". */
        signalHtml: function (dbm, avg, big) {
            if (!parseFloat(dbm) && parseFloat(avg)) {      // No latest reading: the average is the best there is
                dbm = avg;
                avg = null;
            }
            var q = this.quality(dbm), lit = { good: 4, fair: 3, weak: 2, poor: 1, none: 0 }[q[0]], bars = '', i;
            for (i = 1; i <= 4; i++) {
                bars += '<i style="height:' + (i * 25) + '%"' + (i <= lit ? ' class="on"' : '') + '></i>';
            }
            return '<span class="rd-sig ' + q[0] + (big ? ' big' : '') + '" title="' + q[1] + ' signal' + (avg ? ' (average ' + Rd.util.Ui.esc(avg) + ' dBm)' : '') + '">' +
                '<span class="bars">' + bars + '</span>' +
                '<span class="v">' + (parseFloat(dbm) ? Rd.util.Ui.esc(dbm) + ' <small>dBm</small>' : '—') + '</span>' +
                (avg && parseFloat(avg) ? '<span class="a">avg ' + Rd.util.Ui.esc(avg) + '</span>' : '') + '</span>';
        },

        /** Mbit/s as the nodes report it (an int; 0 or null is unknown). */
        rate: function (v) {
            v = parseFloat(v);
            return v ? (v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + ' Gb/s' : Math.round(v) + ' Mb/s') : '—';
        },

        /** Share of sent frames that needed a retry or failed, as a short text (or ''). */
        retryText: function (failed, retries) {
            failed = parseInt(failed, 10) || 0;
            retries = parseInt(retries, 10) || 0;
            return failed || retries ? Ext.util.Format.number(retries, '0,000') + ' retries · ' + Ext.util.Format.number(failed, '0,000') + ' failed' : '';
        },

        /** A pill for a state from the reports: up, down, never. */
        stateHtml: function (state, upText, downText) {
            return state === 'up' ? '<span class="rd-pill ok"><span class="rd-dot"></span>' + (upText || 'Online') + '</span>' :
                '<span class="rd-pill ' + (state === 'never' ? 'idle' : 'off') + '"><span class="rd-dot"></span>' + (state === 'never' ? 'Never seen' : (downText || 'Offline')) + '</span>';
        },

        /** A node or AP waits to reboot: the backend sets reboot_flag and clears it at the next heartbeat. */
        rebootPending: function (n) {
            var f = n && n.reboot_flag;
            return f === true || f === 1 || f === '1';
        },

        REBOOT_TIP: 'Restart pending: it reboots at its next heartbeat, which clears the flag (Restart again cancels it)',

        /**
         * Classic's glyphs before a node or AP name: restart pending (orange power), a node that
         * gets online through the mesh (share; with opts.gw a gateway gets a globe, where no
         * Gateway tag says so already) and, with opts.ap, an AP's own Wi-Fi settings (tag) and
         * VPN tunnels up or down (shield). '' when none applies.
         */
        flagsHtml: function (n, opts) {
            var f = [];
            opts = opts || {};
            if (this.rebootPending(n)) {
                f.push('<i class="x-fa fa-power-off rd-flag reboot" title="' + this.REBOOT_TIP + '"></i>');
            }
            if (!opts.ap && n.gateway === 'no') {
                f.push('<i class="x-fa fa-share-alt rd-flag mesh" title="Mesh node: it gets online through the other nodes"></i>');
            }
            if (!opts.ap && opts.gw && n.gateway === 'yes') {
                f.push('<i class="x-fa fa-globe-africa rd-flag gw" title="Gateway: it has its own way to the internet"></i>');
            }
            if (opts.ap && n.override_flag) {
                f.push('<i class="x-fa fa-tag rd-flag override" title="Own Wi-Fi settings: this access point overrides an SSID or key of its profile"></i>');
            }
            if (opts.ap && (n.vpn === 'up' || n.vpn === 'down')) {
                f.push('<i class="x-fa fa-shield-alt rd-flag vpn-' + n.vpn + '" title="VPN tunnels ' + (n.vpn === 'up' ? 'up' : 'down (one or more)') + '"></i>');
            }
            return f.length ? '<span class="rd-flags">' + f.join('') + '</span>' : '';
        },

        /**
         * Classic's restart is a toggle: it flips reboot_flag, so a device that waits to restart has
         * that restart called off (a way to back off and restart later); the others restart.
         * items: [{ name, reboot_flag }]; noun and how (what a restart does): [one, many]. Gives the
         * confirm's title and text, and the toast for when it is sent.
         */
        restartPlan: function (items, noun, how) {
            var me = this, U = Rd.util.Ui, go = items.filter(function (i) { return !me.rebootPending(i); }), off = items.filter(function (i) { return me.rebootPending(i); }),
                n = function (k) { return k + ' ' + noun[k === 1 ? 0 : 1]; },
                list = function (a) { return a.length <= 5 ? ': <b>' + U.esc(a.map(function (i) { return i.name; }).join(', ')) + '</b>' : ''; },
                parts = [];
            if (go.length) {
                parts.push(n(go.length) + ' will restart' + list(go) + '. ' + how[go.length === 1 ? 0 : 1]);
            }
            if (off.length) {
                parts.push(off.length + ' pending ' + (off.length === 1 ? 'restart' : 'restarts') + ' will be cancelled' + list(off) + '. ' +
                    (off.length === 1 ? 'It keeps' : 'They keep') + ' running; send Restart again when it suits.');
            }
            return {
                title   : go.length ? 'Restart' : 'Cancel restart',
                html    : parts.join('<br><br>'),
                toast   : [go.length ? 'Restart sent to ' + (go.length === 1 ? go[0].name : n(go.length)) : '',
                    off.length ? (off.length === 1 ? 'Restart of ' + off[0].name + ' cancelled' : off.length + ' pending restarts cancelled') : ''].filter(Boolean).join(' · ')
            };
        },

        /** A pill for a pending restart (or ''). */
        rebootHtml: function (n) {
            return this.rebootPending(n) ? '<span class="rd-pill warn rd-rebootpill" title="' + this.REBOOT_TIP + '"><i class="x-fa fa-power-off"></i> Restart pending</span>' : '';
        },

        /** A horizontal share bar (0–1) with a label after it. */
        shareHtml: function (part, label) {
            return '<span class="rd-share"><span class="b"><span style="width:' + Math.max(1, Math.round((part || 0) * 100)) + '%"></span></span>' +
                '<span class="num">' + Rd.util.Ui.esc(label) + '</span></span>';
        },

        // ------------------------------------------------------------ Chart

        /** A stacked bar chart of data_in / data_out per time_unit (hour or day); titles: what the two are ('' for none). */
        chart: function (ref, height, titles) {
            titles = titles || ['Data in', 'Data out'];
            return {
                xtype       : 'container',
                cls         : 'rd-mon-chart',
                height      : height || 220,
                layout      : 'fit',
                items: [{
                    xtype       : 'cartesian',
                    reference   : ref,
                    downloadServerUrl: 'about:blank',
                    insetPadding: { top: 14, left: 6, right: 14, bottom: 6 },
                    innerPadding: { left: 4, right: 4 },
                    store       : { fields: ['time_unit', 'label', { name: 'data_in', type: 'number' }, { name: 'data_out', type: 'number' }], data: [] },
                    background  : { type: 'rect', fillStyle: 'rgba(0,0,0,0)' },
                    interactions: ['itemhighlight'],
                    // No axis animation: in a tab in the background it stops half way, with the labels of the old range
                    animation   : false,
                    axes: [{
                        type        : 'numeric',
                        position    : 'left',
                        fields      : ['data_in', 'data_out'],
                        minimum     : 0,
                        majorTickSteps: 4,
                        renderer    : function (axis, label) { return Rd.util.Ui.bytes(label); }
                    }, {
                        type        : 'category',
                        position    : 'bottom',
                        fields      : ['time_unit']
                    }],
                    series: [{
                        type        : 'bar',
                        title       : titles,
                        xField      : 'time_unit',
                        yField      : ['data_in', 'data_out'],
                        stacked     : true,
                        style       : { minGapWidth: 3, maxBarWidth: 40 },
                        tooltip     : {
                            cls         : 'rd-chart-tip',
                            trackMouse  : true,
                            showDelay   : 0,
                            hideDelay   : 0,
                            renderer    : function (tooltip, record) {
                                var U = Rd.util.Ui;
                                tooltip.setHtml('<b>' + U.esc(record.get('label')) + '</b>' +
                                    (titles[0] ? '<br>' + titles[0] + ' <b>' + U.bytes(record.get('data_in')) + '</b>' : '') +
                                    (titles[1] ? '<br>' + titles[1] + ' <b>' + U.bytes(record.get('data_out')) + '</b>' : ''));
                            }
                        }
                    }]
                }, {
                    xtype       : 'component',
                    reference   : ref + 'Empty',
                    cls         : 'rd-ug-empty',
                    hidden      : true,
                    html        : '<div><b>No data in this span</b><br>Pick a longer span, if there is one.</div>'
                }]
            };
        },

        /** Fill a chart from the usage report's graph items; hides it when it is all zero. */
        fillChart: function (chart, empty, items) {
            var any = false, max = 0, rows = (items || []).map(function (i) {
                var din = parseFloat(i.data_in) || 0, dout = parseFloat(i.data_out) || 0, t = String(i.time_unit || '');
                any = any || din + dout > 0;
                max = Math.max(max, din + dout);
                return { label: t.replace('\n', ' '), time_unit: t.indexOf('\n') !== -1 ? t.split('\n').pop() : t.replace(/ \w+$/, ''), data_in: din, data_out: dout };
            });
            this.niceAxis(chart, max);
            chart.getStore().setData(rows);
            chart.setHidden(!any);
            empty.setHidden(any);
            if (any) { this.colorChart(chart); }
        },

        /** Round axis steps in bytes (1, 2, 2.5 or 5 × KB / MB / GB), as Rd.view.common.vcUsageGraph. */
        niceAxis: function (chart, max) {
            var axis = chart.getAxes()[0], unit = 1, raw, step, steps, mult;
            max = max || 1024;
            while (max / unit >= 1024 && unit < Math.pow(1024, 4)) { unit *= 1024; }
            raw  = max / unit / 4;
            mult = Math.pow(10, Math.floor(Math.log10(raw)));
            step = [1, 2, 2.5, 5, 10].map(function (f) { return f * mult; }).filter(function (f) { return f >= raw; })[0];
            steps = Math.ceil(max / unit / step);
            axis.setMajorTickSteps(steps);
            axis.setMaximum(steps * step * unit);
        },

        cssVar: function (name, fallback) {
            var v = getComputedStyle(document.documentElement).getPropertyValue(name);
            return (v && v.trim()) || fallback;
        },

        /** Colours from the theme (call again on 'rdtheme'); only once the chart has data. */
        colorChart: function (chart) {
            var me = this, c, grid, label;
            if (!chart || chart.destroyed || !chart.getStore().getCount()) { return; }
            c     = [me.cssVar('--chart-in', '#1d5fd6'), me.cssVar('--chart-out', '#8fb5f2')];
            grid  = me.cssVar('--line', '#dfe6f0');
            label = { fillStyle: me.cssVar('--fg-2', '#46536b'), fontSize: 11, fontFamily: me.cssVar('--f-ui', 'sans-serif') };
            chart.setColors(c);
            chart.getSeries()[0].setColors(c);
            chart.getSeries()[0].setHighlight({ fillStyle: me.cssVar('--accent-ink', '#1647a3'), strokeStyle: 'none' });
            chart.getAxes().forEach(function (a) {
                a.setLabel(label);
                a.setStyle({ strokeStyle: grid });
                if (a.getPosition() === 'left') { a.setGrid({ strokeStyle: grid, lineWidth: 1 }); }
            });
            chart.redraw();
        }
    }
});
