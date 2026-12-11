/** Configure › Devices of an AP profile (Rd.view.aps.pnlApDevices). */
Ext.define('Rd.view.aps.vcApDevices', {
    extend  : 'Rd.view.meshes.vcMeshNodes',
    alias   : 'controller.vcApDevices',

    requires: ['Rd.view.meshes.vcMeshNodes', 'Rd.view.aps.gridApList'],

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    profileId: function () {
        return this.getView().getApProfileId();
    },

    reload: function () {
        var me = this, U = Rd.util.Ui, btn = me.lookup('reloadBtn'), id = me.profileId();
        btn.setIconCls('x-fa fa-sync-alt fa-spin');
        Ext.Promise.all([me.api().aps(id), me.api().apLists(id)]).then(function (r) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.items = r[0];
            me.models = {};
            r[1].hardwares.forEach(function (h) { me.models[h.id] = h; });
            me.render();
        }, function (err) {
            if (me.destroyed) { return; }
            btn.setIconCls('x-fa fa-sync-alt');
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the access points')) + '</p></div>');
        });
    },

    refreshPage: function () {
        var page = this.getView().up('pnlSidePage');
        if (page && page.getController().loadSummary) { page.getController().loadSummary(); }
    },

    render: function () {
        var me = this, U = Rd.util.Ui, P = Rd.view.meshes.pnlMeshNodes, A = Rd.view.aps.gridApList, all = me.items || [],
            q = String(me.lookup('search').getValue() || '').trim().toLowerCase(), hex = q.replace(/[^0-9a-f]/gi, ''), items;
        if (!me.items) { return; }
        items = !q ? all : all.filter(function (n) {
            var m = me.models[n.hardware];
            return [n.name, n.description, n.mac, m ? m.name : n.hardware, n.lan_ip, n.last_contact_from_ip].join(' ').toLowerCase().indexOf(q) !== -1 ||
                hex.length >= 4 && String(n.mac || '').replace(/[^0-9a-f]/gi, '').toLowerCase().indexOf(hex) !== -1;
        });
        me.lookup('title').setHtml('<b>Access points</b> <span class="rd-muted">' + all.length + '</span>');
        if (!all.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder">' + U.icon('ap') + '<h2>No access points yet</h2>' +
                '<p>Add an access point with its MAC address and model. When it boots with APdesk firmware it finds this profile and fetches its settings.</p></div>');
            return;
        }
        if (!items.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder small"><p>No access point matches <b>' + U.esc(q) + '</b>.</p></div>');
            return;
        }
        me.lookup('list').setHtml('<div class="rd-entrylist">' + items.map(function (n) {
            var m = me.models[n.hardware], tags = [], l = P.LINKS[n.internet_connection] || (n.internet_connection === 'wifi_ent' ? ['Wi-Fi client, WPA-Enterprise', 'fa-wifi'] : null);
            if (l && n.internet_connection !== 'auto_detect') { tags.push('<span class="rd-tag info"><i class="x-fa ' + l[1] + '"></i> ' + U.esc(l[0]) + '</span>'); }
            if (n.admin_state && n.admin_state !== 'active') { tags.push(A.adminHtml(n.admin_state)); }
            (n.ssids || []).forEach(function (e) { tags.push('<span class="rd-tag"><i class="x-fa fa-wifi"></i> ' + U.esc(e.name) + '</span>'); });
            return '<div class="rd-entry-row" data-id="' + n.id + '" tabindex="0" role="button">' +
                '<div class="rd-nodepic"><img src="' + P.photo(m && m.photo_file_name) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"></div>' +
                '<div class="main"><div class="n">' + U.esc(n.name) + (n.description ? ' <span class="rd-muted">' + U.esc(n.description) + '</span>' : '') + '</div>' +
                '<div class="s">' + U.esc(m ? m.name : n.hardware) + ' · <span class="rd-mono">' + U.esc(n.mac) + '</span>' + (n.lan_ip ? ' · <span class="rd-mono">' + U.esc(n.lan_ip) + '</span>' : '') + '</div>' +
                (tags.length ? '<div class="tags">' + tags.join('') + '</div>' : '') + '</div>' +
                '<div class="exit rd-muted">' + (n.last_contact ? 'Seen ' + U.esc(Ext.util.Format.date(new Date(n.last_contact), 'j M Y H:i')) : 'Never seen') + '</div>' +
                '<button class="rd-iconbtn-raw" data-act="delete" data-id="' + n.id + '" title="Delete" aria-label="Delete ' + U.esc(n.name) + '"><i class="x-fa fa-trash-alt"></i></button>' +
                '</div>';
        }).join('') + '</div>');
    },

    onAdd: function () {
        var me = this;
        Rd.view.aps.pnlApDevice.open(me.profileId(), null, function () { me.saved(); });
    },

    onEdit: function (id) {
        var me = this;
        Rd.view.aps.pnlApDevice.open(me.profileId(), id, function () { me.saved(); });
    },

    onDelete: function (id) {
        var me = this, U = Rd.util.Ui, n = me.find(id);
        if (!n) { return; }
        U.confirm('Delete access point', 'Delete <b>' + U.esc(n.name) + '</b> (' + U.esc(n.mac) + ')? Its settings and history go too. ' +
            'If it is still running, it shows up as an unknown node the next time it contacts the server.', function (btn) {
            if (btn !== 'yes') { return; }
            Rd.getApplication().getController('cAps').del([id]).then(function () {
                U.toast('Deleted ' + n.name);
                me.saved();
            }, function (err) {
                U.toast(U.errorText(err, 'Could not delete the access point'));
            });
        });
    }
});
