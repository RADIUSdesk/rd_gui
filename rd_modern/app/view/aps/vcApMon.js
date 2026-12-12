/**
 * Base of an AP's Monitor screens (Bandwidth, SQM, WAN, VPN, Internet speed): the mesh Monitor
 * base (span, reload menu, auto reload) on Rd.controller.cAps, with the bits they share.
 */
Ext.define('Rd.view.aps.vcApMon', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcApMon',

    requires: ['Rd.view.meshes.vcMeshMonitor'],

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    apId: function () {
        return this.getView().getApId();
    },

    onReload: function () {
        var page = this.getView().up('pnlSidePage');
        this.load();
        if (page) { page.getController().loadSummary(); }
    },

    statics: {
        /** KPI tiles: [icon, label, value, sub, cls]. */
        kpisHtml: function (list) {
            return list.map(function (k) {
                return '<div class="rd-kpi' + (k[4] ? ' ' + k[4] : '') + '"><div class="k"><i class="x-fa ' + k[0] + '"></i>' + k[1] + '</div>' +
                    '<div class="v">' + k[2] + '</div><div class="s">' + (k[3] || '&nbsp;') + '</div></div>';
            }).join('');
        },

        /** A big empty / help state. */
        placeholderHtml: function (icon, title, text) {
            return '<div class="rd-placeholder"><i class="x-fa ' + icon + '"></i><h2>' + title + '</h2>' + (text ? '<p>' + text + '</p>' : '') + '</div>';
        },

        /** Bits per second, readable (iperf, SQM limits). */
        bps: function (v) {
            v = parseFloat(v) || 0;
            if (v >= 1e9) { return (v / 1e9).toFixed(2) + ' Gb/s'; }
            if (v >= 1e6) { return (v / 1e6).toFixed(v >= 1e8 ? 0 : 1) + ' Mb/s'; }
            if (v >= 1e3) { return Math.round(v / 1e3) + ' kb/s'; }
            return Math.round(v) + ' b/s';
        },

        /** Seconds as 2d 3h, 4h 5m or 6m 7s. */
        duration: function (s) {
            s = parseInt(s, 10) || 0;
            var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
            return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m ? m + 'm ' + (s % 60) + 's' : s + 's';
        },

        /** The legend over a chart. */
        legendHtml: function (a, b) {
            return '<span class="rd-mon-legend"><i class="sw in"></i>' + a + (b ? ' <i class="sw out"></i>' + b : '') + '</span>';
        }
    }
});
