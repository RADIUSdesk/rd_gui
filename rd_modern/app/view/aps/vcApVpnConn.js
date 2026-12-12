/** VPN connection drawer (Rd.view.aps.pnlApVpnConn). */
Ext.define('Rd.view.aps.vcApVpnConn', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcApVpnConn',

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) { me.close(); }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.lookup('exits').on('painted', function (c) {
            c.el.on('click', me.onPick, me);
            c.el.on('keydown', function (e) { if (e.getKey() === e.ENTER || e.getKey() === e.SPACE) { e.preventDefault(); me.onPick(e); } });
        }, me, { single: true });
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    DEFAULTS: { vpn_type: 'wg', wg_port: 51820, ovpn_port: 1194, ovpn_tls: 'none', ipsec_if_id: 1 },

    /** o: { apId, conn, all, exits, saved } */
    start: function (o) {
        var me = this, U = Rd.util.Ui, c = Ext.apply({}, o.conn || me.DEFAULTS), fields = me.fields();
        me.o = o;
        me.picked = (c.ap_vpn_exits || []).slice();
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-shield-alt"></i></div><div class="who"><h3>' +
            (o.conn ? U.esc(o.conn.name) : 'New VPN connection') + '</h3><div class="s">VPN connection of this access point</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.close(); });
        fields.forEach(function (f) {
            var v = c[f], fld = me.lookup(f);
            if (fld.isXType('numberfield')) { v = parseInt(v, 10) || me.DEFAULTS[f] || null; }
            fld.setValue(v === undefined || v === null ? (fld.isXType('selectfield') ? me.DEFAULTS[f] : '') : v);
            fld.setError && fld.setError(null);
        });
        me.lookup('name').setValue(c.name || '');
        me.lookup('name').setError(null);
        me.lookup('ap_vpn_macs').setValue(String(c.ap_vpn_macs || '').split('\n').filter(function (m) { return m.trim(); }).join('\n'));
        me.lookup('ap_vpn_macs').setError(null);
        me.lookup('vpnType').setValue(c.vpn_type || 'wg');
        me.lookup('ztIf').setHtml(c.zt_ifname ? 'Interface on the access point: <span class="mono">' + U.esc(c.zt_ifname) + '</span>' : 'The interface name follows from the network ID when you save.');
        me.lookup('delBtn').setHidden(!o.conn);
        me.onType();
        me.onTls();
        me.renderExits();
        me.getView().show();
        me.getView().down('[cls~=rd-vpnconn-body]').getScrollable().scrollTo(0, 0);
        if (!o.conn) { Ext.defer(function () { if (!me.destroyed) { me.lookup('name').focus(); } }, 300); }
    },

    /** Every type's fields. */
    fields: function () {
        var F = this.api().VPN_FIELDS;
        return [].concat(F.wg, F.ovpn, F.ipsec, F.zt);
    },

    vpnType: function () {
        return this.lookup('vpnType').getValue() || 'wg';
    },

    onType: function () {
        var me = this, t = me.vpnType();
        ['wg', 'ovpn', 'ipsec', 'zt'].forEach(function (k) { me.lookup('box_' + k).setHidden(k !== t); });
    },

    onTls: function () {
        this.lookup('ovpn_tls_value').setHidden((this.lookup('ovpn_tls').getValue() || 'none') === 'none');
    },

    renderExits: function () {
        var me = this, U = Rd.util.Ui, exits = me.o.exits || [];
        me.lookup('exits').setHtml('<div class="rd-lbl">Exit points</div><div class="rd-hint">The clients of these exit points (NAT + DHCP, active) go out through the tunnel.</div>' +
            (exits.length ? exits.map(function (e) {
                var on = me.picked.indexOf(e.id) !== -1, name = String(e.name).trim().replace(/^\((.*)\)$/, '$1').replace(/\) \(/g, ', ');
                return '<span class="rd-pick' + (on ? ' on' : '') + '" data-v="' + e.id + '" tabindex="0" role="checkbox" aria-checked="' + on + '">' +
                    '<i class="x-fa ' + (on ? 'fa-check' : 'fa-plus') + '"></i>' + U.esc(name || 'Exit ' + e.id) + '</span>';
            }).join('') : '<div class="rd-hint">The profile of this access point has no active NAT + DHCP exit point.</div>'));
    },

    onPick: function (e) {
        var t = e.getTarget('[data-v]'), v;
        if (!t) { return; }
        v = parseInt(t.getAttribute('data-v'), 10);
        if (this.picked.indexOf(v) === -1) { this.picked.push(v); } else { Ext.Array.remove(this.picked, v); }
        this.renderExits();
        this.lookup('exits').el.down('[data-v="' + v + '"]').focus();
    },

    /** The connection as the form has it (only the fields of its type), or null when a field is wrong. */
    values: function () {
        var me = this, t = me.vpnType(), c = { vpn_type: t }, ok = true, list = ['name'].concat(me.api().VPN_FIELDS[t], ['ap_vpn_macs']),
            name = String(me.lookup('name').getValue() || '').trim();
        list.forEach(function (f) {
            var fld = me.lookup(f);
            if (!fld.isHidden(true) && fld.validate && !fld.validate()) { ok = false; }
            c[f] = fld.getValue();
        });
        if (ok && (me.o.all || []).some(function (x) { return x.name.trim().toLowerCase() === name.toLowerCase() && (!me.o.conn || x.id !== me.o.conn.id); })) {
            me.lookup('name').setError('Another connection of this access point has this name');
            ok = false;
        }
        if (!ok) { return null; }
        c.name = name;
        c.ap_vpn_macs = String(c.ap_vpn_macs || '').split('\n').map(function (m) { return m.trim(); }).filter(function (m) { return m; }).join('\n');
        c.ap_vpn_exits = me.picked.slice();
        if (me.o.conn) { c.id = me.o.conn.id; }
        return c;
    },

    /** The whole list goes to the server (it deletes what is missing): the others as they are. */
    send: function (list, okText) {
        var me = this, U = Rd.util.Ui, o = me.o;
        me.lookup('saveBtn').disable();
        me.lookup('delBtn').disable();
        return me.api().saveVpnConnections(o.apId, list).then(function () {
            if (me.destroyed) { return; }
            me.lookup('saveBtn').enable();
            me.lookup('delBtn').enable();
            U.toast(okText + ': the access point gets it at its next check-in');
            me.close();
            if (o.saved) { o.saved(); }
        }, function (err) {
            if (me.destroyed) { return; }
            me.lookup('saveBtn').enable();
            me.lookup('delBtn').enable();
            // Errors come per field as <id>_<field>
            Ext.Object.each((err && err.errors) || {}, function (k, v) {
                var f = me.lookup(k.replace(/^\d+_/, ''));
                if (f && f.setError) { f.setError(String(v).trim()); }
            });
            U.toast(U.errorText(err, 'Could not save the VPN connections'));
        });
    },

    onSave: function () {
        var me = this, c = me.values(), list;
        if (!c) { return; }
        list = (me.o.all || []).filter(function (x) { return !me.o.conn || x.id !== me.o.conn.id; }).concat([c]);
        me.send(list, me.o.conn ? 'Saved ' + c.name : 'Added ' + c.name);
    },

    onDelete: function () {
        var me = this, U = Rd.util.Ui, o = me.o;
        if (!o.conn) { return; }
        U.confirm('Delete VPN connection', 'Delete <b>' + U.esc(o.conn.name) + '</b>? This cannot be undone. What went through it goes straight out again.', function (b) {
            if (b !== 'yes') { return; }
            me.send((o.all || []).filter(function (x) { return x.id !== o.conn.id; }), 'Deleted ' + o.conn.name);
        });
    },

    close: function () {
        this.getView().hide();
    }
});
