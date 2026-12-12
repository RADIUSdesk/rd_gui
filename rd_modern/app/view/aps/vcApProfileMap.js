/** AP profile › Map (Rd.view.aps.pnlApProfileMap): the mesh map's controller with APs. */
Ext.define('Rd.view.aps.vcApProfileMap', {
    extend  : 'Rd.view.meshes.vcMeshMap',
    alias   : 'controller.vcApProfileMap',

    init: function () {
        this.callParent();
        this.lookup('mode').getItems().getAt(1).setText('Place APs');
        this.lookup('prefBtn').setHidden(true);     // The backend keeps no map view for an AP profile
    },

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    load: function (fit) {
        var me = this, U = Rd.util.Ui, btn = me.lookup('reloadBtn');
        if (!me.map) { return; }
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        me.api().aps(me.getView().getApProfileId()).then(function (list) {
            var num = function (v) { return v === null || v === undefined || v === '' ? null : parseFloat(v); };
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.pref = null;
            me.pairs = [];
            me.nodes = list.map(function (a) {
                return {
                    id      : a.id,
                    name    : a.name,
                    hw      : a.hw_human || a.hardware,
                    mac     : a.mac,
                    ip      : a.lan_ip || a.last_contact_from_ip,
                    lat     : num(a.lat),
                    lng     : num(a.lon),
                    state   : a.state === 'up' || a.state === 'down' ? a.state : 'never',
                    admin   : a.admin_state,
                    gateway : null,
                    seen    : a.last_contact_human || null
                };
            });
            me.draw(fit);
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            U.toast(U.errorText(err, 'Could not load the map'));
        });
    },

    popup: function (n) {
        var div = this.callParent([n]), U = Rd.util.Ui, me = this, s;
        if (n.admin && n.admin !== 'active') {
            s = document.createElement('div');
            s.className = 's';
            s.innerHTML = '<span class="rd-tag warn">' + (n.admin === 'suspended' ? 'Suspended' : 'Deactivated') + '</span>';
            div.insertBefore(s, div.children[3] || null);
        }
        s = document.createElement('div');
        s.className = 's';
        s.innerHTML = '<a href="#' + U.esc(Rd.getApplication().getController('cAps').pageHash(n.id)) + '">Open the access point</a>';
        div.appendChild(s);
        return div;
    },

    renderSide: function () {
        var me = this, U = Rd.util.Ui, edit = me.editing(), on = [], off = [], row, all = me.nodes || [];
        row = function (n, placed) {
            return '<div class="rd-mapnode' + (me.moved[n.id] ? ' moved' : '') + '" data-id="' + n.id + '" tabindex="0" role="button">' +
                '<span class="dot ' + n.state + '"></span><div class="main"><div class="n">' + U.esc(n.name) + '</div>' +
                '<div class="s">' + (me.moved[n.id] ? (me.moved[n.id].lat === null ? 'Taken off, not saved' : 'Moved, not saved') : placed ? U.esc(n.hw || '') : 'Not on the map') + '</div></div>' +
                (!placed && edit ? '<button class="rd-btn-raw" data-act="place" data-id="' + n.id + '">Place</button>' : '') + '</div>';
        };
        all.forEach(function (n) { (me.pos(n) ? on : off).push(n); });
        me.lookup('title').setHtml('<b>Map</b> <span class="rd-muted">' + on.length + ' of ' + all.length + ' access points placed</span>');
        me.lookup('side').setHtml(
            (!all.length ? '<div class="rd-hint">This AP profile has no access points yet.</div>' : '') +
            (off.length ? '<div class="rd-section-t">Not on the map</div>' + off.map(function (n) { return row(n, false); }).join('') +
                (edit ? '' : '<div class="rd-hint">Switch to <b>Place APs</b> to put them on the map.</div>') : '') +
            (on.length ? '<div class="rd-section-t">On the map</div>' + on.map(function (n) { return row(n, true); }).join('') : '') +
            '<div class="rd-maplegend"><span><i class="dot up"></i>Online</span><span><i class="dot down"></i>Offline</span><span><i class="dot never"></i>Never seen</span></div>');
    },

    renderBar: function () {
        var me = this, n = me.pending();
        me.lookup('editBar').setHidden(!me.editing());
        me.lookup('editInfo').setHtml(n ? '<b>' + n + '</b> access point' + (n === 1 ? '' : 's') + ' moved. Save to keep the positions.' :
            'Drag a marker to move an access point. Place the ones in the list on the right at the middle of the map.');
        me.lookup('undoBtn').setDisabled(!n);
        me.lookup('saveBtn').setDisabled(!n);
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, api = me.api(), ids = Object.keys(me.moved), btn = me.lookup('saveBtn');
        btn.disable();
        Ext.Promise.all(ids.map(function (id) {
            var m = me.moved[id];
            return m.lat === null ? Rd.util.Session.request(api.getUrlMapApDelete(), { id: id }) :
                Rd.util.Session.request(api.getUrlMapApSave(), { id: id, lat: m.lat, lng: m.lng });
        })).then(function () {
            if (me.destroyed) { return; }
            U.toast('Saved the positions of ' + ids.length + ' access point' + (ids.length === 1 ? '' : 's'));
            me.moved = {};
            me.load(false);
        }, function (err) {
            if (me.destroyed) { return; }
            btn.enable();
            U.toast(U.errorText(err, 'Could not save the positions'));
        });
    }
});
