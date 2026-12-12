/** Configure › VPN connections (Rd.view.aps.pnlApVpnSetup). */
Ext.define('Rd.view.aps.vcApVpnSetup', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcApVpnSetup',

    TYPES   : { wg: 'WireGuard', ovpn: 'OpenVPN', ipsec: 'IKEv2 + IPsec', zt: 'ZeroTier' },

    init: function () {
        var me = this;
        me.lookup('list').on('painted', function (c) {
            c.el.on('click', me.onListClick, me);
            c.el.on('keydown', function (e) { if (e.getKey() === e.ENTER) { me.onListClick(e); } });
        }, me, { single: true });
        me.getView().on('activate', me.load, me);
        me.load();
    },

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    apId: function () {
        return this.getView().getApId();
    },

    load: function () {
        var me = this, U = Rd.util.Ui, id = me.apId();
        Ext.Promise.all([me.api().vpnConnections(id), me.api().vpnExits(id)]).then(function (r) {
            if (me.destroyed) { return; }
            me.items = r[0];
            me.exits = r[1];
            me.render();
        }, function (err) {
            if (me.destroyed) { return; }
            me.lookup('list').setHtml('<div class="rd-placeholder"><p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the VPN connections')) + '</p></div>');
        });
    },

    /** Where a connection goes. */
    endpoint: function (c) {
        return { wg: c.wg_endpoint + (c.wg_port ? ':' + c.wg_port : ''), ovpn: c.ovpn_server + (c.ovpn_port ? ':' + c.ovpn_port : ''), ipsec: c.ipsec_server,
            zt: 'Network ' + c.zt_network_id + (c.zt_ifname ? ' · ' + c.zt_ifname : '') }[c.vpn_type] || '';
    },

    exitName: function (id) {
        var e = Ext.Array.findBy(this.exits || [], function (x) { return x.id === id; });
        return e ? String(e.name).trim().replace(/^\((.*)\)$/, '$1').replace(/\) \(/g, ', ') : 'Exit ' + id;
    },

    render: function () {
        var me = this, U = Rd.util.Ui, items = me.items || [];
        me.lookup('title').setHtml('<b>VPN connections</b> <span class="rd-muted">' + items.length + '</span>');
        if (!items.length) {
            me.lookup('list').setHtml('<div class="rd-placeholder"><i class="x-fa fa-shield-alt"></i><h2>No VPN connections yet</h2>' +
                '<p>A VPN connection takes the traffic of chosen exit points or devices of this access point through a tunnel ' +
                '(WireGuard, OpenVPN, IKEv2 + IPsec or ZeroTier) instead of straight to the internet.</p></div>');
            return;
        }
        me.lookup('list').setHtml('<div class="rd-entrylist">' + items.map(function (c) {
            var macs = String(c.ap_vpn_macs || '').split('\n').filter(function (m) { return m.trim(); }), routes = [];
            (c.ap_vpn_exits || []).forEach(function (id) { routes.push('<span class="rd-tag"><i class="x-fa fa-sign-out-alt"></i> ' + U.esc(me.exitName(id)) + '</span>'); });
            if (macs.length) { routes.push('<span class="rd-tag"><i class="x-fa fa-laptop"></i> ' + macs.length + (macs.length === 1 ? ' device' : ' devices') + '</span>'); }
            return '<div class="rd-entry-row" data-id="' + c.id + '" tabindex="0" role="button">' +
                '<div class="ic"><i class="x-fa fa-shield-alt"></i></div>' +
                '<div class="main"><div class="n">' + U.esc(c.name) + ' <span class="rd-muted">' + U.esc(me.TYPES[c.vpn_type] || c.vpn_type) + '</span></div>' +
                '<div class="s mono">' + U.esc(me.endpoint(c)) + '</div>' +
                '<div class="tags">' + (routes.length ? routes.join(' ') : '<span class="rd-tag warn">Routes nothing yet</span>') + '</div></div>' +
                '<i class="x-fa fa-chevron-right go"></i></div>';
        }).join('') + '</div>');
    },

    onListClick: function (e) {
        var row = e.getTarget('.rd-entry-row'), id, c;
        if (!row) { return; }
        id = parseInt(row.getAttribute('data-id'), 10);
        c = Ext.Array.findBy(this.items || [], function (x) { return x.id === id; });
        if (c) { this.open(c); }
    },

    onAdd: function () {
        this.open(null);
    },

    open: function (c) {
        var me = this;
        Rd.view.aps.pnlApVpnConn.open({
            apId    : me.apId(),
            conn    : c,
            all     : me.items || [],
            exits   : me.exits || [],
            saved   : function () { me.load(); }
        });
    }
});
