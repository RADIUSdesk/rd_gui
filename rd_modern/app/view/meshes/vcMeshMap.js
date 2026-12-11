/** Monitor › Map (Rd.view.meshes.pnlMeshMap). */
Ext.define('Rd.view.meshes.vcMeshMap', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshMap',

    TILES   : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    ATTRIB  : '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',

    statics: {
        /** Leaflet (the copy in resources/js), loaded once. */
        loadLeaflet: function () {
            var C = this;
            if (window.L && window.L.map) { return Ext.Promise.resolve(); }
            if (!C.lib) {
                C.lib = new Ext.Promise(function (resolve, reject) {
                    var css = document.createElement('link'), s = document.createElement('script');
                    css.rel = 'stylesheet';
                    css.href = 'resources/js/leaflet/leaflet.css';
                    document.head.appendChild(css);
                    s.src = 'resources/js/leaflet.js';
                    s.onload = resolve;
                    s.onerror = function () { C.lib = null; reject({ message: 'Could not load the map library' }); };
                    document.head.appendChild(s);
                });
            }
            return C.lib;
        }
    },

    init: function () {
        var me = this;
        me.moved = {};          // id → { lat, lng } to save; lat null is "take off the map"
        me.lookup('side').on('painted', function (c) {
            c.el.on('click', me.onSideClick, me);
        }, me, { single: true });
        me.lookup('map').on('painted', me.onPainted, me);
        me.lookup('map').on('resize', function () { if (me.map) { me.map.invalidateSize(); } });
    },

    destroy: function () {
        if (this.map) { this.map.remove(); this.map = null; }
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cMeshes');
    },

    onPainted: function () {
        var me = this;
        if (me.map) {
            me.map.invalidateSize();
            return;
        }
        Rd.view.meshes.vcMeshMap.loadLeaflet().then(function () {
            if (me.destroyed || me.map) { return; }
            me.map = L.map(me.lookup('map').el.dom, { zoomControl: true, worldCopyJump: true });
            L.tileLayer(me.TILES, { maxZoom: 19, attribution: me.ATTRIB }).addTo(me.map);
            me.links = L.layerGroup().addTo(me.map);
            me.markers = L.layerGroup().addTo(me.map);
            me.load(true);
        }, function (err) {
            if (me.destroyed) { return; }
            me.lookup('map').setHtml('<div class="rd-placeholder"><p class="rd-err">' + Rd.util.Ui.esc(err.message) + '</p></div>');
        });
    },

    onReload: function () {
        var me = this;
        if (!me.pending()) {
            me.load(false);
            return;
        }
        Rd.util.Ui.confirm('Positions not saved', 'Drop the positions you have not saved, and reload?', function (btn) {
            if (btn !== 'yes') { return; }
            me.moved = {};
            me.load(false);
        });
    },

    load: function (fit) {
        var me = this, U = Rd.util.Ui, id = me.getView().getMeshId(), api = me.api(), btn = me.lookup('reloadBtn');
        if (!me.map) { return; }
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        Ext.Promise.all([api.nodes(id), api.overview(id), Rd.util.Session.request(api.getUrlMapPref(), { mesh_id: id }).then(function (r) { return r.data || {}; }, function () { return {}; })]).then(function (r) {
            var shape;
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            shape = Rd.view.meshes.vcMeshOverview.prototype.shape.call(Rd.view.meshes.vcMeshOverview.prototype, r[1]);
            me.pref = r[2];
            me.nodes = r[0].map(function (n) {
                var s = shape.nodes[n.id] || {};
                return {
                    id      : n.id,
                    name    : n.name,
                    hw      : n.hw_human || n.hardware,
                    mac     : n.mac,
                    ip      : n.ip,
                    lat     : n.lat === null || n.lat === undefined ? null : parseFloat(n.lat),
                    lng     : n.lng === null || n.lng === undefined ? null : parseFloat(n.lng),
                    state   : s.state || 'never',
                    gateway : s.gateway || null,
                    seen    : s.seen || null
                };
            });
            me.pairs = shape.pairOrder.map(function (k) { return shape.pairs[k]; });
            me.draw(fit);
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            U.toast(U.errorText(err, 'Could not load the map'));
        });
    },

    editing: function () {
        return this.lookup('mode').getValue() === 'edit';
    },

    /** Where node n is now: its unsaved position when it was moved. */
    pos: function (n) {
        var m = this.moved[n.id];
        if (m) { return m.lat === null ? null : [m.lat, m.lng]; }
        return n.lat !== null && n.lng !== null && !isNaN(n.lat) && !isNaN(n.lng) ? [n.lat, n.lng] : null;
    },

    find: function (id) {
        return Ext.Array.findBy(this.nodes || [], function (n) { return n.id === id; });
    },

    icon: function (n) {
        var cls = 'rd-mapmark ' + n.state + (n.gateway ? ' gw' : '') + (this.moved[n.id] ? ' moved' : '') + (this.editing() ? ' drag' : '');
        return L.divIcon({
            className   : '',
            html        : '<div class="' + cls + '"><i class="x-fa ' + (n.gateway ? 'fa-globe' : 'fa-wifi') + '"></i></div><div class="rd-maplbl">' + Rd.util.Ui.esc(n.name) + '</div>',
            iconSize    : [28, 28],
            iconAnchor  : [14, 14],
            popupAnchor : [0, -14]
        });
    },

    draw: function (fit) {
        var me = this, U = Rd.util.Ui, edit = me.editing(), byId = {}, placed = [], bounds;
        me.markers.clearLayers();
        me.links.clearLayers();
        me.markerById = {};
        (me.nodes || []).forEach(function (n) {
            var p = me.pos(n), m;
            byId[n.id] = n;
            if (!p) { return; }
            placed.push(p);
            m = L.marker(p, { icon: me.icon(n), draggable: edit, keyboard: true, title: n.name, riseOnHover: true });
            m.bindPopup(function () { return me.popup(n); }, { minWidth: 200 });
            m.on('dragend', function (e) {
                var ll = e.target.getLatLng();
                me.moved[n.id] = { lat: +ll.lat.toFixed(8), lng: +ll.lng.toFixed(8) };
                me.draw(false);
            });
            m.addTo(me.markers);
            me.markerById[n.id] = m;
        });
        (me.pairs || []).forEach(function (p) {
            var a = byId[p.a], b = byId[p.b], pa = a && me.pos(a), pb = b && me.pos(b), tp, q, line;
            if (!pa || !pb) { return; }
            tp = Math.max.apply(Math, p.dirs.map(function (d) { return parseFloat(d.tp) || 0; }));
            q = p.alpha <= 0 ? 'gone' : tp >= 100000 ? 'good' : tp >= 30000 ? 'fair' : tp > 0 ? 'weak' : 'fair';
            line = L.polyline([pa, pb], { className: 'rd-maplink ' + q, weight: p.alpha > 0 ? 4 : 2, interactive: true });
            line.bindTooltip(U.esc(a.name) + ' ↔ ' + U.esc(b.name) + (tp ? ': ' + me.rate(tp) : '') + (p.alpha > 0 ? '' : ' (not heard lately)'), { sticky: true });
            line.addTo(me.links);
        });
        if (fit) {
            if (placed.length) {
                bounds = L.latLngBounds(placed);
                me.map.fitBounds(bounds.pad(0.3), { maxZoom: 18 });
            } else if (me.pref && me.pref.lat !== undefined && me.pref.lat !== null) {
                me.map.setView([parseFloat(me.pref.lat), parseFloat(me.pref.lng)], parseInt(me.pref.zoom, 10) || 16);
            } else {
                me.map.setView([0, 0], 2);
            }
        }
        me.renderSide();
        me.renderBar();
    },

    rate: function (kbit) {
        return kbit >= 1000 ? +(kbit / 1000).toFixed(kbit >= 10000 ? 0 : 1) + ' Mbit/s' : kbit + ' kbit/s';
    },

    popup: function (n) {
        var U = Rd.util.Ui, me = this, div = document.createElement('div'), p = me.pos(n);
        div.className = 'rd-mappop';
        div.innerHTML = '<div class="n">' + U.esc(n.name) + '</div>' +
            '<div class="s">' + U.esc(n.hw || '') + '</div>' +
            '<div class="s"><span class="rd-pill ' + (n.state === 'up' ? 'ok' : n.state === 'down' ? 'bad' : '') + '">' +
            (n.state === 'up' ? 'Online' : n.state === 'down' ? 'Offline' : 'Never seen') + '</span>' + (n.gateway ? ' <span class="rd-tag info">Gateway</span>' : '') + '</div>' +
            (n.seen ? '<div class="s">Last seen ' + U.esc(n.seen) + '</div>' : '') +
            '<div class="s rd-mono">' + U.esc(n.mac || '') + (n.ip ? ' · ' + U.esc(n.ip) : '') + '</div>' +
            (p ? '<div class="s rd-mono">' + p[0].toFixed(6) + ', ' + p[1].toFixed(6) + '</div>' : '') +
            (me.editing() ? '<button class="rd-btn-raw" data-act="unplace">Take off the map</button>' : '');
        div.addEventListener('click', function (e) {
            if (e.target.getAttribute('data-act') === 'unplace') {
                me.moved[n.id] = { lat: null, lng: null };
                me.map.closePopup();
                me.draw(false);
            }
        });
        return div;
    },

    renderSide: function () {
        var me = this, U = Rd.util.Ui, edit = me.editing(), on = [], off = [], row;
        row = function (n, placed) {
            return '<div class="rd-mapnode' + (me.moved[n.id] ? ' moved' : '') + '" data-id="' + n.id + '" tabindex="0" role="button">' +
                '<span class="dot ' + n.state + '"></span><div class="main"><div class="n">' + U.esc(n.name) + (n.gateway ? ' <i class="x-fa fa-globe" title="Gateway"></i>' : '') + '</div>' +
                '<div class="s">' + (me.moved[n.id] ? (me.moved[n.id].lat === null ? 'Taken off, not saved' : 'Moved, not saved') : placed ? U.esc(n.hw || '') : 'Not on the map') + '</div></div>' +
                (!placed && edit ? '<button class="rd-btn-raw" data-act="place" data-id="' + n.id + '">Place</button>' : '') + '</div>';
        };
        (me.nodes || []).forEach(function (n) { (me.pos(n) ? on : off).push(n); });
        me.lookup('title').setHtml('<b>Map</b> <span class="rd-muted">' + on.length + ' of ' + (me.nodes || []).length + ' nodes placed</span>');
        me.lookup('side').setHtml(
            (!(me.nodes || []).length ? '<div class="rd-hint">This mesh has no nodes yet.</div>' : '') +
            (off.length ? '<div class="rd-section-t">Not on the map</div>' + off.map(function (n) { return row(n, false); }).join('') +
                (edit ? '' : '<div class="rd-hint">Switch to <b>Place nodes</b> to put them on the map.</div>') : '') +
            (on.length ? '<div class="rd-section-t">On the map</div>' + on.map(function (n) { return row(n, true); }).join('') : '') +
            '<div class="rd-maplegend"><span><i class="dot up"></i>Online</span><span><i class="dot down"></i>Offline</span><span><i class="dot never"></i>Never seen</span>' +
            '<span><i class="ln good"></i>100+ Mbit/s</span><span><i class="ln fair"></i>30 to 100</span><span><i class="ln weak"></i>Under 30</span><span><i class="ln gone"></i>Not heard lately</span></div>');
    },

    renderBar: function () {
        var me = this, n = me.pending(), edit = me.editing();
        me.lookup('editBar').setHidden(!edit);
        me.lookup('editInfo').setHtml(n ? '<b>' + n + '</b> node' + (n === 1 ? '' : 's') + ' moved. Save to keep the positions.' :
            'Drag a marker to move a node. Place the nodes in the list on the right at the middle of the map.');
        me.lookup('undoBtn').setDisabled(!n);
        me.lookup('saveBtn').setDisabled(!n);
    },

    pending: function () {
        return Ext.Object.getSize(this.moved || {});
    },

    onSideClick: function (e) {
        var me = this, place = e.getTarget('[data-act=place]'), row = e.getTarget('.rd-mapnode'), id, n, p, c;
        if (place) {
            id = parseInt(place.getAttribute('data-id'), 10);
            c = me.map.getCenter();
            // A little apart from the others placed at the same spot
            me.moved[id] = { lat: +(c.lat + (Math.random() - 0.5) * 0.0002).toFixed(8), lng: +(c.lng + (Math.random() - 0.5) * 0.0002).toFixed(8) };
            me.draw(false);
            return;
        }
        if (row) {
            id = parseInt(row.getAttribute('data-id'), 10);
            n = me.find(id);
            p = n && me.pos(n);
            if (p) {
                me.map.setView(p, Math.max(me.map.getZoom(), 17));
                if (me.markerById[id]) { me.markerById[id].openPopup(); }
            }
        }
    },

    onMode: function () {
        var me = this;
        if (!me.editing() && me.pending()) {
            Rd.util.Ui.confirm('Positions not saved', 'Drop the positions you have not saved?', function (btn) {
                if (btn === 'yes') {
                    me.moved = {};
                    me.draw(false);
                } else {
                    me.lookup('mode').setValue('edit');
                }
            });
            return;
        }
        if (me.map) { me.draw(false); }
    },

    onUndo: function () {
        this.moved = {};
        this.draw(false);
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), ids = Object.keys(me.moved), btn = me.lookup('saveBtn');
        btn.disable();
        Ext.Promise.all(ids.map(function (id) {
            var m = me.moved[id];
            return m.lat === null ?
                Rd.util.Session.request(api.getUrlMapDelete(), { id: id }) :
                Rd.util.Session.request(api.getUrlMapSave(), { id: id, lat: m.lat, lng: m.lng });
        })).then(function () {
            if (me.destroyed) { return; }
            U.toast('Saved the positions of ' + ids.length + ' node' + (ids.length === 1 ? '' : 's'));
            me.moved = {};
            me.load(false);
        }, function (err) {
            if (me.destroyed) { return; }
            btn.enable();
            U.toast(U.errorText(err, 'Could not save the positions'));
        });
    },

    /** The map opens here when no node is placed yet (Classic's map preferences). */
    onSavePref: function () {
        var me = this, U = Rd.util.Ui, c = me.map.getCenter(), z = me.map.getZoom();
        Rd.util.Session.request(me.api().getUrlMapPrefEdit(), null, 'POST', {
            mesh_id: me.getView().getMeshId(), map_lat: +c.lat.toFixed(8), map_lng: +c.lng.toFixed(8), map_zoom: z
        }).then(function () {
            U.toast('This mesh\'s map now opens here when no node is placed');
            me.pref = { lat: c.lat, lng: c.lng, zoom: z };
        }, function (err) {
            U.toast(U.errorText(err, 'Could not save the view'));
        });
    }
});
