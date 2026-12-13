/**
 * Mesh overview (Rd.view.meshes.pnlMeshOverview): loads Cytoscape on first use (the same
 * library files as Classic, in resources/js), draws the nodes and links of
 * mesh-reports/overview, and keeps the side panel (node list, or the node / link picked).
 *
 * What the backend sends, and how it is drawn:
 *   node colour  green: heard from within the mesh's dead-after time; orange: not since;
 *                blue: never. Drawn as Online / Offline / Never seen in the theme's colours.
 *   node shape   square when the node is a gateway (gateway is not "none").
 *   link         one per direction (A→B and B→A), each with metric, throughput (tp, kbit/s),
 *                TQ, hwmode and algo; colour and alpha say how fresh it is: green / blue
 *                recent, grey older, alpha 0 too old (Classic draws those invisible). Here
 *                the two directions are one line: solid when recent, dashed when older,
 *                dotted and faint when too old ("last known"), so a mesh that is down
 *                still shows how it was linked.
 * A reload keeps the nodes where they are when the mesh still has the same nodes and links.
 */
Ext.define('Rd.view.meshes.vcMeshOverview', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshOverview',

    LAYOUT_KEY  : 'rd-mesh-layout',
    LIBS        : ['cytoscape.min.js', 'layout-base.js', 'avsdf-base.js', 'cytoscape-avsdf.js'],
    FRESH       : ['#01823d', '#0a3cf6'],   // MeshReportsController $green / $dark_blue

    init: function () {
        var me = this;
        me.lookup('layoutSeg').setValue(me.storedLayout());
        me.setReloadMenu();
        me.renderLegend();
        me.lookup('graph').on('resize', me.onGraphResize, me);
        me.lookup('side').el.on('click', me.onSideClick, me);
        Ext.on('rdtheme', me.onTheme, me);
        me.load();
    },

    destroy: function () {
        Ext.un('rdtheme', this.onTheme, this);
        this.setAutoReload(0);
        if (this.cy) {
            this.cy.destroy();
            this.cy = null;
        }
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    // ------------------------------------------------------------ Library

    statics: {
        libs: null,

        /** Cytoscape and the avsdf layout, loaded once, in order (each needs the one before). */
        loadLibs: function (files) {
            var C = this;
            if (window.cytoscape && window.cytoscapeAvsdf) {
                return Ext.Promise.resolve();
            }
            if (!C.libs) {
                C.libs = files.reduce(function (p, f) {
                    return p.then(function () {
                        return new Ext.Promise(function (resolve, reject) {
                            var s = document.createElement('script');
                            s.src = 'resources/js/' + f;
                            s.onload = resolve;
                            s.onerror = function () { reject({ message: 'Could not load the graph library (' + f + ')' }); };
                            document.head.appendChild(s);
                        });
                    });
                }, Ext.Promise.resolve()).then(null, function (err) {
                    C.libs = null;      // Try again next time
                    throw err;
                });
            }
            return C.libs;
        }
    },

    // ------------------------------------------------------------ Loading

    load: function () {
        var me = this, view = me.getView(), id = view.getMeshId(), first = !me.data;
        if (me.busy) { return; }
        me.busy = true;
        if (first) {
            me.message('Loading the mesh…');
        }
        me.lookup('reloadBtn').setIconCls('x-fa fa-sync-alt fa-spin');
        Ext.Promise.all([Rd.view.meshes.vcMeshOverview.loadLibs(me.LIBS), me.api().overview(id)]).then(function (res) {
            me.busy = false;
            if (me.destroyed) { return; }
            me.lookup('reloadBtn').setIconCls('x-fa fa-sync-alt');
            me.data = me.shape(res[1]);
            me.draw();
            me.renderSide();
        }, function (err) {
            me.busy = false;
            if (me.destroyed) { return; }
            me.lookup('reloadBtn').setIconCls('x-fa fa-sync-alt');
            if (first) {
                me.message(Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'Could not load the mesh')), true);
            }
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the mesh'));
        });
    },

    onReload: function () {
        var page = this.getView().up('pnlMesh');
        this.load();
        if (page) { page.getController().loadSummary(); }
    },

    /**
     * The report as the page uses it: nodes by id, and links per pair of nodes (both
     * directions kept for the details), drawn with the freshest direction.
     */
    shape: function (r) {
        var me = this, nodes = {}, order = [], pairs = {}, pairOrder = [];
        r.nodes.forEach(function (n) {
            var d = n.data || {};
            nodes[d.id] = {
                id      : d.id,
                name    : d.name || ('Node ' + d.id),
                hardware: d.hardware_name || d.hardware,   // name (backend-round), id from older backends
                gateway : d.gateway && d.gateway !== 'none' ? d.gateway : null,
                state   : d.color === 'green' ? 'up' : d.color === 'orange' ? 'down' : 'never',
                seen    : d.last_contact_human,
                last    : d.last_contact,
                links   : []
            };
            order.push(d.id);
        });
        r.edges.forEach(function (e) {
            var d = e.data || {}, a = Math.min(d.source, d.target), b = Math.max(d.source, d.target), key = a + '_' + b, p,
                alpha = parseFloat(d.alpha) || 0,
                dir = {
                    from    : d.source,
                    to      : d.target,
                    metric  : d.metric,
                    tp      : d.tp,
                    tq      : d.tq,
                    hwmode  : d.hwmode,
                    algo    : d.algo,
                    gateway : d.gateway === 'yes',
                    alpha   : alpha,
                    fresh   : alpha > 0 && me.FRESH.indexOf(String(d.color).toLowerCase()) !== -1,
                    width   : parseFloat(d.width) || 0
                };
            if (!nodes[a] || !nodes[b]) { return; }
            p = pairs[key];
            if (!p) {
                p = pairs[key] = { key: key, a: a, b: b, dirs: [] };
                pairOrder.push(key);
            }
            p.dirs.push(dir);
        });
        pairOrder.forEach(function (k) {
            var p = pairs[k];
            p.alpha = Math.max.apply(Math, p.dirs.map(function (x) { return x.alpha; }));
            p.fresh = p.dirs.some(function (x) { return x.fresh; });
            p.width = Math.max.apply(Math, p.dirs.map(function (x) { return x.width; }));
            nodes[p.a].links.push(p);
            nodes[p.b].links.push(p);
        });
        return { nodes: nodes, order: order, pairs: pairs, pairOrder: pairOrder };
    },

    // ------------------------------------------------------------ Graph

    elements: function () {
        var d = this.data, els = [];
        d.order.forEach(function (id) {
            var n = d.nodes[id];
            els.push({ group: 'nodes', data: { id: 'n' + id, nid: id, label: n.name, state: n.state, gw: n.gateway ? 1 : 0 } });
        });
        d.pairOrder.forEach(function (k) {
            var p = d.pairs[k];
            els.push({ group: 'edges', data: {
                id      : 'e' + k,
                key     : k,
                source  : 'n' + p.a,
                target  : 'n' + p.b,
                w       : p.alpha > 0 ? Math.max(1.5, Math.min(6, p.width / 2.5)) : 1.5,
                op      : p.alpha > 0 ? Math.max(0.45, Math.min(1, p.alpha)) : 0.5,
                fresh   : p.fresh ? 1 : 0,
                gone    : p.alpha > 0 ? 0 : 1
            } });
        });
        return els;
    },

    /** Same nodes and links as drawn now: update in place (keeps positions and zoom). */
    sameShape: function (els) {
        var cy = this.cy, ids = els.map(function (e) { return e.data.id; }).sort().join(',');
        return cy && cy.elements().map(function (e) { return e.id(); }).sort().join(',') === ids;
    },

    draw: function () {
        var me = this, els, dom = me.lookup('graph').el.dom.querySelector('.rd-topo-cy');
        if (!me.data.order.length) {
            if (me.cy) { me.cy.elements().remove(); }
            me.message('<div class="rd-placeholder"><h2>No nodes in this mesh yet</h2><p>Nodes added under Configure › Nodes show up here, with the links between them.</p></div>', false, true);
            return;
        }
        if (!dom.offsetWidth || !dom.offsetHeight) {
            me.pendingDraw = true;      // Not on screen yet: draw on the first resize
            return;
        }
        me.pendingDraw = false;
        me.message(null);
        els = me.elements();
        if (!me.cy) {
            me.cy = window.cytoscape({
                container           : dom,
                elements            : els,
                style               : me.style(),
                minZoom             : 0.2,
                maxZoom             : 3,
                wheelSensitivity    : 0.25,
                boxSelectionEnabled : false,
                autounselectify     : false
            });
            me.cy.on('tap', 'node', function (e) { me.pick('node', e.target.data('nid')); });
            me.cy.on('tap', 'edge', function (e) { me.pick('link', e.target.data('key')); });
            me.cy.on('tap', function (e) { if (e.target === me.cy) { me.pick(null); } });
            me.cy.on('mouseover', 'node, edge', function () { dom.style.cursor = 'pointer'; });
            me.cy.on('mouseout', 'node, edge', function () { dom.style.cursor = ''; });
            me.runLayout();
            return;
        }
        if (me.sameShape(els)) {
            els.forEach(function (e) { me.cy.getElementById(e.data.id).data(e.data); });
            return;
        }
        me.cy.elements().remove();
        me.cy.add(els);
        me.runLayout();
        if (me.picked && !me.pickedExists()) {
            me.pick(null);
        }
    },

    runLayout: function () {
        var me = this, name = me.lookup('layoutSeg').getValue() || 'avsdf', opts;
        if (!me.cy) { return; }
        opts = name === 'cose' ?
            { name: 'cose', animate: false, padding: 40, randomize: true, nodeRepulsion: function () { return 400000; },
              idealEdgeLength: function () { return 110; }, nodeOverlap: 20, componentSpacing: 80, numIter: 1000 } :
            { name: 'avsdf', animate: false, padding: 40, nodeSeparation: 120 };
        me.cy.layout(opts).run();
        me.fit();
        me.syncPicked();
    },

    /** Everything in view, but no closer than 1.5:1 (a mesh of two nodes would fill the screen). */
    fit: function () {
        var cy = this.cy;
        if (!cy) { return; }
        cy.fit(undefined, 40);
        if (cy.zoom() > 1.5) {
            cy.zoom(1.5);
            cy.center();
        }
    },

    onLayoutChange: function (seg, v) {
        try { localStorage.setItem(this.LAYOUT_KEY, v); } catch (e) { /* storage may be off */ }
        this.runLayout();
    },

    storedLayout: function () {
        var v;
        try { v = localStorage.getItem(this.LAYOUT_KEY); } catch (e) { v = null; }
        return v === 'cose' ? 'cose' : 'avsdf';
    },

    onFit: function () {
        this.fit();
    },

    onGraphResize: function () {
        var me = this;
        if (me.cy) {
            me.cy.resize();
        } else if (me.pendingDraw && me.data) {
            Ext.defer(function () { if (!me.destroyed && me.pendingDraw) { me.draw(); } }, 30);
        }
    },

    message: function (html, isError, raw) {
        var el = this.lookup('graph').el.dom.querySelector('.rd-topo-msg');
        el.innerHTML = html ? (raw ? html : '<div class="rd-placeholder"><p' + (isError ? ' class="rd-err"' : '') + '>' + html + '</p></div>') : '';
        el.style.display = html ? '' : 'none';
    },

    // ------------------------------------------------------------ Colours

    css: function (name) {
        return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    },

    style: function () {
        var me = this, c = function (n) { return me.css(n); }, font = c('--f-ui') || 'sans-serif';
        return [{
            selector: 'node',
            style: {
                'label'                 : 'data(label)',
                'font-family'           : font,
                'font-size'             : 11,
                'font-weight'           : 600,
                'color'                 : c('--fg'),
                'text-valign'           : 'bottom',
                'text-margin-y'         : 6,
                'text-background-color' : c('--surface'),
                'text-background-opacity': 0.85,
                'text-background-padding': 2,
                'text-background-shape' : 'roundrectangle',
                'width'                 : 30,
                'height'                : 30,
                'background-color'      : c('--idle'),
                'border-width'          : 3,
                'border-color'          : c('--surface'),
                'shape'                 : 'ellipse'
            }
        }, {
            selector: 'node[state = "up"]',
            style: { 'background-color': c('--ok') }
        }, {
            selector: 'node[state = "down"]',
            style: { 'background-color': c('--warn') }
        }, {
            selector: 'node[state = "never"]',
            style: { 'background-color': c('--surface'), 'border-color': c('--fg-3'), 'border-width': 2 }
        }, {
            selector: 'node[gw = 1]',
            style: { 'shape': 'round-rectangle', 'width': 34, 'height': 34 }
        }, {
            selector: 'node:selected',
            style: { 'border-color': c('--accent'), 'border-width': 4, 'overlay-opacity': 0 }
        }, {
            selector: 'edge',
            style: {
                'curve-style'   : 'straight',
                'width'         : 'data(w)',
                'opacity'       : 'data(op)',
                'line-color'    : c('--ok'),
                'overlay-opacity': 0
            }
        }, {
            selector: 'edge[fresh = 0]',
            style: { 'line-color': c('--fg-3'), 'line-style': 'dashed', 'line-dash-pattern': [6, 4] }
        }, {
            selector: 'edge[gone = 1]',
            style: { 'line-style': 'dotted', 'line-dash-pattern': [2, 4] }
        }, {
            selector: 'edge:selected',
            style: { 'line-color': c('--accent'), 'opacity': 1 }
        }];
    },

    onTheme: function () {
        if (this.cy) { this.cy.style(this.style()); }
    },

    renderLegend: function () {
        this.lookup('legend').setHtml(
            '<span><i class="dot up"></i>Online</span><span><i class="dot down"></i>Offline</span><span><i class="dot never"></i>Never seen</span>' +
            '<span><i class="sq"></i>Gateway</span><span><i class="ln"></i>Recent link</span><span><i class="ln old"></i>Older link</span>' +
            '<span><i class="ln gone"></i>Last known link</span>');
    },

    // ------------------------------------------------------------ Picking and the side panel

    pick: function (kind, id) {
        this.picked = kind ? { kind: kind, id: id } : null;
        this.syncPicked();
        this.renderSide();
    },

    pickedExists: function () {
        var p = this.picked, d = this.data;
        return !!(p && d && (p.kind === 'node' ? d.nodes[p.id] : d.pairs[p.id]));
    },

    syncPicked: function () {
        var me = this, cy = me.cy, p = me.picked, el;
        if (!cy) { return; }
        cy.elements().unselect();
        if (!p) { return; }
        el = cy.getElementById(p.kind === 'node' ? 'n' + p.id : 'e' + p.id);
        if (el && el.length) {
            el.select();
        }
    },

    onSideClick: function (e) {
        var me = this, t = e.getTarget('[data-pick]'), el;
        if (!t) { return; }
        e.preventDefault();
        if (t.getAttribute('data-pick') === 'none') {
            me.pick(null);
            return;
        }
        me.pick(t.getAttribute('data-pick'), t.getAttribute('data-kind') === 'link' ? t.getAttribute('data-id') : parseInt(t.getAttribute('data-id'), 10));
        if (me.cy && me.picked && me.picked.kind === 'node') {
            el = me.cy.getElementById('n' + me.picked.id);
            if (el.length) { me.cy.animate({ center: { eles: el }, duration: 250 }); }
        }
    },

    renderSide: function () {
        var me = this, d = me.data, p = me.picked;
        if (!d) { return; }
        if (p && !me.pickedExists()) {
            p = me.picked = null;
        }
        me.lookup('side').setHtml(!p ? me.listHtml() : p.kind === 'node' ? me.nodeHtml(d.nodes[p.id]) : me.linkHtml(d.pairs[p.id]));
    },

    STATES: {
        up      : ['Online', 'up'],
        down    : ['Offline', 'down'],
        never   : ['Never seen', 'never']
    },

    stateHtml: function (n) {
        var U = Rd.util.Ui, s = this.STATES[n.state];
        return '<span class="rd-topo-state ' + s[1] + '"><i class="dot ' + s[1] + '"></i>' + s[0] +
            (n.state !== 'never' && n.seen ? ' · ' + U.esc(n.seen) : '') + '</span>';
    },

    listHtml: function () {
        var me = this, U = Rd.util.Ui, d = me.data, up = 0, down = 0, never = 0, rows;
        d.order.forEach(function (id) {
            var s = d.nodes[id].state;
            if (s === 'up') { up++; } else if (s === 'down') { down++; } else { never++; }
        });
        rows = d.order.slice().sort(function (a, b) {
            return d.nodes[a].name.localeCompare(d.nodes[b].name, undefined, { numeric: true });
        }).map(function (id) {
            var n = d.nodes[id];
            return '<a href="#" class="rd-topo-row" data-pick="node" data-kind="node" data-id="' + id + '">' +
                '<span class="n">' + U.esc(n.name) + (n.gateway ? ' <span class="rd-tag">Gateway</span>' : '') + '</span>' +
                me.stateHtml(n) + '</a>';
        }).join('');
        return '<div class="rd-topo-h"><b>Nodes</b><span class="rd-muted">' + d.order.length + '</span></div>' +
            '<div class="rd-topo-counts"><span><b>' + up + '</b> online</span><span><b>' + down + '</b> offline</span>' +
            (never ? '<span><b>' + never + '</b> never seen</span>' : '') + '<span><b>' + d.pairOrder.length + '</b> links</span></div>' +
            (rows ? rows + '<p class="rd-hint">Tap a node or a link in the drawing for its details.</p>' : '<p class="rd-muted">No nodes yet.</p>');
    },

    nodeHtml: function (n) {
        var me = this, U = Rd.util.Ui, d = me.data, links;
        links = n.links.slice().sort(function (a, b) { return b.alpha - a.alpha; }).map(function (p) {
            var other = d.nodes[p.a === n.id ? p.b : p.a], out = Ext.Array.findBy(p.dirs, function (x) { return x.from === n.id; }) || p.dirs[0];
            return '<a href="#" class="rd-topo-row" data-pick="link" data-kind="link" data-id="' + p.key + '">' +
                '<span class="n">' + U.esc(other.name) + '</span>' +
                '<span class="rd-topo-link' + (p.alpha <= 0 ? ' gone' : p.fresh ? '' : ' old') + '">' + me.tpText(out) +
                (p.alpha <= 0 ? ' · last known' : p.fresh ? '' : ' · older') + '</span></a>';
        }).join('');
        return '<a href="#" class="rd-topo-back" data-pick="none"><i class="x-fa fa-chevron-left"></i> All nodes</a>' +
            '<h3 class="rd-topo-name">' + U.esc(n.name) + '</h3>' + me.stateHtml(n) +
            '<dl class="rd-dl rd-topo-dl">' +
            '<dt>Last contact</dt><dd>' + (n.last ? U.esc(U.fmtDate(n.last, 'j M Y H:i')) : '<span class="rd-muted">Never</span>') + '</dd>' +
            '<dt>Gateway</dt><dd>' + (n.gateway ? '<span class="rd-tag">' + U.esc(n.gateway) + '</span>' : '<span class="rd-muted">No</span>') + '</dd>' +
            '<dt>Hardware</dt><dd class="mono">' + U.esc(n.hardware || '') + '</dd>' +
            '</dl>' +
            '<div class="rd-topo-h"><b>Links</b><span class="rd-muted">' + n.links.length + '</span></div>' +
            (links || '<p class="rd-muted">This node reports no neighbours.</p>');
    },

    linkHtml: function (p) {
        var me = this, U = Rd.util.Ui, d = me.data, a = d.nodes[p.a], b = d.nodes[p.b];
        return '<a href="#" class="rd-topo-back" data-pick="none"><i class="x-fa fa-chevron-left"></i> All nodes</a>' +
            '<h3 class="rd-topo-name">' + U.esc(a.name) + ' ↔ ' + U.esc(b.name) + '</h3>' +
            '<span class="rd-topo-link' + (p.alpha <= 0 ? ' gone' : p.fresh ? '' : ' old') + '">' +
            (p.alpha <= 0 ? 'Last known: not heard for over three times the dead-after time' : p.fresh ? 'Recent' : 'Older: not heard within the dead-after time') + '</span>' +
            p.dirs.map(function (x) {
                return '<div class="rd-topo-h"><b>' + U.esc(d.nodes[x.from].name) + ' → ' + U.esc(d.nodes[x.to].name) + '</b></div>' +
                    '<dl class="rd-dl rd-topo-dl">' +
                    '<dt>Throughput</dt><dd>' + me.tpText(x) + '</dd>' +
                    '<dt>Metric</dt><dd class="num">' + U.esc(x.metric) + '</dd>' +
                    (x.tq !== null && x.tq !== undefined ? '<dt>TQ</dt><dd class="num">' + U.esc(x.tq) + '</dd>' : '') +
                    '<dt>Radio</dt><dd>' + U.esc(x.hwmode || '—') + '</dd>' +
                    '<dt>Routing</dt><dd>' + U.esc(x.algo || '—') + (x.gateway ? ' · <span class="rd-tag">Towards a gateway</span>' : '') + '</dd>' +
                    '</dl>';
            }).join('');
    },

    /** BATMAN V reports throughput in kbit/s; BATMAN IV only a TQ (0–255). */
    tpText: function (x) {
        var tp = parseFloat(x.tp);
        if (tp > 0) {
            return tp >= 1000 ? Ext.util.Format.number(tp / 1000, tp >= 100000 ? '0' : '0.0') + ' Mbit/s' : Math.round(tp) + ' kbit/s';
        }
        if (x.tq !== null && x.tq !== undefined && x.tq !== '') {
            return 'TQ ' + Rd.util.Ui.esc(x.tq);
        }
        return 'metric ' + Rd.util.Ui.esc(x.metric);
    },

    // ------------------------------------------------------------ Reload (as on the lists)

    setReloadMenu: function () {
        var me = this, btn = me.lookup('reloadBtn'), opts = [[0, 'Stop auto reload'], [30, 'Every 30 seconds'], [60, 'Every minute'], [300, 'Every 5 minutes']];
        btn.setMenu({
            cls     : 'rd-menu',
            items   : [{ text: 'Reload now', iconCls: 'x-fa fa-sync-alt', handler: me.onReload, scope: me }, { xtype: 'menuseparator' }].concat(opts.map(function (o) {
                return {
                    text    : o[1],
                    group   : 'rdAutoMesh',
                    xtype   : 'menuradioitem',
                    value   : o[0],
                    checked : (me.autoSecs || 0) === o[0],
                    handler : function () { me.setAutoReload(o[0]); }
                };
            }))
        });
    },

    /** Only reloads while the page is on screen (it stays alive when another page is shown). */
    setAutoReload: function (secs) {
        var me = this, info = me.lookup('autoInfo');
        if (me.autoTimer) {
            clearInterval(me.autoTimer);
            me.autoTimer = null;
        }
        me.autoSecs = secs || 0;
        if (me.autoSecs) {
            me.autoTimer = setInterval(function () {
                if (!me.destroyed && me.getView().isVisible(true)) { me.onReload(); }
            }, me.autoSecs * 1000);
        }
        if (info && !info.destroyed) {
            info.setHidden(!me.autoSecs);
            info.setHtml(me.autoSecs ? 'Auto reload: ' + (me.autoSecs < 60 ? me.autoSecs + 's' : (me.autoSecs / 60) + ' min') : '');
        }
    }
});
