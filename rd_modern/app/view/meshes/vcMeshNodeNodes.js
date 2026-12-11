/** Node ↔ Nodes (Rd.view.meshes.pnlMeshNodeNodes). */
Ext.define('Rd.view.meshes.vcMeshNodeNodes', {
    extend  : 'Rd.view.meshes.vcMeshMonitor',
    alias   : 'controller.vcMeshNodeNodes',

    requires: ['Rd.view.meshes.vcMeshMonitor'],

    init: function () {
        var me = this;
        me.lookup('matrix').on('painted', function (c) {
            c.el.on('click', me.onMatrixClick, me);
        }, me, { single: true });
        me.callParent();
    },

    load: function () {
        var me = this, token = {};
        me.token = token;
        me.busy(true);
        me.api().nodeLinks(me.meshId(), me.span).then(function (rows) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.loaded = true;
            me.rows = rows;
            me.render();
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.busy(false);
            me.fail(err, 'the links', me.lookup('matrix'));
        });
    },

    render: function () {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, rows = me.rows || [], names = [], cell = {}, ids = {};
        if (!rows.length) {
            me.lookup('matrix').setHtml('<div class="rd-placeholder small"><i class="x-fa fa-project-diagram"></i><h2>No links in ' + M.spanText(me.span) + '</h2>' +
                '<p>The nodes report the nodes they hear. Pick a longer span, or check that the nodes are on.</p></div>');
            me.lookup('list').setHtml('');
            return;
        }
        rows.forEach(function (r) {
            [r.name, r.peer_name].forEach(function (n) {
                if (names.indexOf(n) === -1) { names.push(n); }
            });
            cell[r.name + '\u0000' + r.peer_name] = r;
            ids[r.name] = r.node_id;
        });
        me.lookup('matrix').setHtml('<div class="rd-mon-cardh"><b>Who hears whom</b><span class="rd-muted">Average signal in ' + M.spanText(me.span) + '. Rows are the node that hears, columns the node it hears.</span></div>' +
            '<div class="rd-mon-matrixwrap"><table class="rd-mon-matrix"><thead><tr><th></th>' + names.map(function (n) {
                return '<th><span>' + U.esc(n) + '</span></th>';
            }).join('') + '</tr></thead><tbody>' + names.map(function (a) {
                return '<tr><th>' + U.esc(a) + '</th>' + names.map(function (b) {
                    var r = cell[a + '\u0000' + b], q;
                    if (a === b) { return '<td class="self"></td>'; }
                    if (!r) { return '<td class="none" title="' + U.esc(a) + ' does not hear ' + U.esc(b) + '">·</td>'; }
                    q = M.quality(r.signal_avg);
                    return '<td class="q-' + q[0] + '" data-link="' + r.id + '" tabindex="0" title="' + U.esc(a) + ' hears ' + U.esc(b) + ': ' + q[1].toLowerCase() + ', ' +
                        U.esc(r.signal_avg) + ' dBm average, ' + U.esc(r.signal) + ' dBm last">' + (parseFloat(r.signal_avg) ? U.esc(r.signal_avg) : '?') + '</td>';
                }).join('') + '</tr>';
            }).join('') + '</tbody></table>' +
            '<div class="rd-mon-mlegend">' + [['good', '−60 dBm or better'], ['fair', '−60 to −70'], ['weak', '−70 to −80'], ['poor', 'below −80'], ['none', 'not heard']].map(function (l) {
                return '<span><i class="q-' + l[0] + '"></i>' + l[1] + '</span>';
            }).join('') + '</div></div>');
        me.renderList(names);
    },

    renderList: function (names) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, rows = me.rows || [];
        me.lookup('list').setHtml('<div class="rd-section-t rd-mon-lt">Links <span class="rd-muted">' + rows.length + '</span></div>' + names.map(function (n) {
            var mine = rows.filter(function (r) { return r.name === n; }), first = mine[0];
            if (!mine.length) { return ''; }
            mine.sort(function (a, b) { return (parseFloat(b.signal_avg) || -200) - (parseFloat(a.signal_avg) || -200); });
            return '<div class="rd-mon-group"><div class="gh"><i class="x-fa fa-broadcast-tower"></i><b>' + U.esc(n) + '</b>' +
                '<span class="rd-muted">hears ' + mine.length + (mine.length === 1 ? ' node' : ' nodes') + ' · reported ' + U.esc(first.l_contact_human || first.l_modified_human || '') + '</span></div>' +
                mine.map(function (r) {
                    var retry = M.retryText(r.l_tx_failed, r.l_tx_retries);
                    return '<div class="rd-mon-dev link" data-link="' + r.id + '">' +
                        '<div class="sig">' + M.signalHtml(r.signal, r.signal_avg) + '</div>' +
                        '<div class="who"><div class="n">' + U.esc(r.peer_name) + '</div><div class="s"><span class="mono">' + U.esc(r.mac) + '</span>' +
                        (retry ? ' · ' + U.esc(retry) : '') + '</div></div>' +
                        '<div class="data" title="Sent ↑ to and received ↓ from this node in ' + M.spanText(me.span) + '"><span>↑ ' + U.bytes(r.tx_bytes) + '</span><span>↓ ' + U.bytes(r.rx_bytes) + '</span></div>' +
                        '<div class="rate" title="Latest bit rate sending ↑ and receiving ↓"><span>↑ ' + M.rate(r.l_tx_bitrate) + '</span><span>↓ ' + M.rate(r.l_rx_bitrate) + '</span></div>' +
                        '<div class="seen"><span class="rd-muted">' + U.esc(r.l_modified_human || '') + '</span></div></div>';
                }).join('') + '</div>';
        }).join(''));
    },

    /** A matrix cell: show that link in the list. */
    onMatrixClick: function (e) {
        var td = e.getTarget('[data-link]'), el, list = this.lookup('list').el;
        if (!td) { return; }
        el = list.down('[data-link="' + td.getAttribute('data-link') + '"]');
        if (!el) { return; }
        list.select('.rd-mon-dev.hit').removeCls('hit');
        el.addCls('hit');
        el.dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});
