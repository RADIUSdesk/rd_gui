/**
 * "Test RADIUS" (Classic's RADIUS client window, cRadiusClient): a right-side drawer over the list
 * that sends one authentication request (Access-Request) for a permanent user, voucher or device
 * with its own credentials, and shows the request and reply attributes. Not routed.
 *
 *   Rd.view.common.pnlRadiusTest.open({ userType: 'voucher', id: 12, name: 'rawfear' });
 *
 * The user type and user can be changed in the drawer (as in Classic). The request only goes out
 * on "Send", as it is a real login attempt for that user. Classic offers Authentication only.
 */
Ext.define('Rd.view.common.pnlRadiusTest', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlRadiusTest',

    URL         : '/cake4/rd_cake/free-radius/test_radius.json',

    /** user_type → what test_radius wants and where the picker finds them. */
    TYPES: {
        permanent   : { text: 'Permanent user', param: 'user_id',    url: '/cake4/rd_cake/permanent-users/index.json', mono: false },
        voucher     : { text: 'Voucher',        param: 'voucher_id', url: '/cake4/rd_cake/vouchers/index.json',        mono: true },
        device      : { text: 'Device',         param: 'device_id',  url: '/cake4/rd_cake/devices/index.json',     mono: true }
    },

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.common.pnlRadiusTest');
                Ext.Viewport.add(d);
            }
            d.show();
            d.start(o || {});
            return d;
        },

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.hide();
            }
        }
    },

    side        : 'right',
    cls         : 'rd-drawer rd-rtest',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 560,
    maxWidth    : '100%',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        itemId      : 'head',
        cls         : 'rd-d-head',
        html        : '<div class="row"><div class="rd-avatar lg"><svg class="i"><use href="#i-pulse"/></svg></div>' +
                      '<div class="who"><h3>RADIUS client</h3><div class="s">Test an authentication request</div></div>' +
                      '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close"><svg class="i"><use href="#i-x"/></svg></button></div>'
    }, {
        xtype       : 'container',
        cls         : 'rd-d-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype   : 'container',
            cls     : 'rd-form2',
            layout  : 'auto',
            defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under' },
            items: [{
                xtype       : 'selectfield',
                itemId      : 'type',
                label       : 'User type',
                displayField: 'text',
                valueField  : 'id',
                autoSelect  : false,
                store       : { fields: ['id', 'text'], data: [] }
            }, {
                xtype       : 'combobox',
                itemId      : 'user',
                label       : 'User',
                valueField  : 'id',
                displayField: 'name',
                queryMode   : 'remote',
                queryParam  : 'query',   // the backend's combo filter (username / name LIKE)
                minChars    : 1,
                forceSelection: true,
                clearable   : false,
                placeholder : 'Type to search',
                store       : {
                    // Permanent users come back with username, vouchers and devices with name
                    fields  : ['id', 'username', { name: 'name', depends: ['username'], convert: function (v, r) { return v || r.get('username'); } }],
                    pageSize: 25,
                    proxy   : {
                        type    : 'ajax',
                        reader  : { type: 'json', rootProperty: 'items', totalProperty: 'totalCount' }
                    }
                }
            }]
        }, {
            xtype   : 'component',
            itemId  : 'result',
            cls     : 'rd-rtest-result'
        }]
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'component', flex: 1 },
            { xtype: 'button', itemId: 'closeBtn', cls: 'rd-btn', text: 'Close' },
            { xtype: 'button', itemId: 'sendBtn', cls: 'rd-btn primary', text: 'Send', iconCls: 'x-fa fa-paper-plane' }
        ]
    }],

    initialize: function () {
        var me = this, type = me.down('#type'), user = me.down('#user');
        me.callParent();
        type.getStore().setData(Ext.Object.getKeys(me.TYPES).map(function (k) { return { id: k, text: me.TYPES[k].text }; }));
        type.on('change', function (f, v) { if (!me.starting) { me.setType(v); } });
        user.on('change', function () { me.updateSend(); me.intro(); });
        me.down('#closeBtn').setHandler(function () { me.hide(); });
        me.down('#sendBtn').setHandler(function () { me.send(); });
        me.down('#head').on('painted', function (c) {
            c.el.on('click', function () { me.hide(); }, null, { delegate: '[data-act=close]' });
        }, null, { single: true });
    },

    /** o: { userType, id, name } of the selected row, or nothing for an empty form. */
    start: function (o) {
        var me = this, user = me.down('#user');
        me.seq = (me.seq || 0) + 1;   // a late reply for an earlier test must not show up
        me.starting = true;
        me.down('#type').setValue(o.userType || 'permanent');
        me.starting = false;
        me.setType(o.userType || 'permanent');
        if (o.id) {
            user.getStore().loadData([{ id: o.id, name: o.name }]);
            user.setValue(o.id);
        }
        me.intro();
        me.updateSend();
    },

    setType: function (t) {
        var me = this, user = me.down('#user'), cfg = me.TYPES[t];
        me.type = t;
        me.seq = (me.seq || 0) + 1;
        user.setValue(null);
        user.getStore().removeAll();
        user.getStore().getProxy().setUrl(cfg.url);
        user.setLabel(t === 'permanent' ? 'Username' : cfg.text);
        user.toggleCls('rd-mono', cfg.mono);
        me.intro();
        me.updateSend();
    },

    current: function () {
        var user = this.down('#user'), r = user.getSelection();
        return user.getValue() ? { id: user.getValue(), name: r ? r.get('name') : user.getInputValue() } : null;
    },

    updateSend: function () {
        var btn = this.down('#sendBtn');
        btn.setDisabled(!this.current() || this.busy);
        btn.setText(this.sentFor && this.sentFor === this.type + ':' + this.down('#user').getValue() ? 'Send again' : 'Send');
    },

    intro: function () {
        var me = this, c = me.current(), U = Rd.util.Ui, mono = me.TYPES[me.type].mono;
        me.sentFor = null;
        me.down('#result').setHtml('<div class="rd-rtest-intro">' +
            (c ? 'Sends one Access-Request for <b' + (mono ? ' class="mono"' : '') + '>' + U.esc(c.name) + '</b> with its own username and password, and shows the reply.'
               : 'Pick the ' + me.TYPES[me.type].text.toLowerCase() + ' to test.') +
            '<div class="rd-hint">It counts as a real login attempt and shows up in the authentication log.</div></div>');
    },

    send: function () {
        var me = this, c = me.current(), seq = me.seq, key = me.type + ':' + (c && c.id), params = { user_type: me.type };
        if (!c) { return; }
        params[me.TYPES[me.type].param] = c.id;
        me.busy = true;
        me.updateSend();
        me.down('#result').setHtml('<div class="rd-imp-status"><i class="x-fa fa-spinner fa-spin"></i> Waiting for the RADIUS server…</div>');
        Rd.util.Session.request(me.URL, params, 'POST').then(function (r) {
            if (seq === me.seq && !me.destroyed) { me.showResult(r.data || {}); }
        }, function (err) {
            if (seq === me.seq && !me.destroyed) {
                me.down('#result').setHtml('<div class="rd-imp-status rd-imp-bad"><i class="x-fa fa-exclamation-circle"></i> ' +
                    Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'The test could not run (does this user have a password?)')) + '</div>');
            }
        }).then(function () {
            if (me.destroyed) { return; }
            me.busy = false;
            if (seq === me.seq) { me.sentFor = key; }
            me.updateSend();
        });
    },

    showResult: function (d) {
        var U = Rd.util.Ui, sent = d.send_exp || [], got = d.re_exp || [], st,
            card = function (cls, title, rows, empty) {
                return '<div class="rd-rtest-card ' + cls + '"><div class="rd-section-t">' + title + '</div>' + (rows.length ?
                    '<dl class="rd-dl">' + rows.map(function (a) {
                        return '<dt class="mono">' + U.esc(a.attribute) + '</dt><dd class="mono">' + U.esc(a.value) + '</dd>';
                    }).join('') + '</dl>' : '<div class="rd-hint">' + empty + '</div>') + '</div>';
            };
        if (!(d.received || []).length) {
            st = ['bad', 'fa-exclamation-circle', 'No reply', 'The RADIUS server did not answer.'];
        } else if (d.failed) {
            st = ['bad', 'fa-times-circle', 'Access-Reject', 'The RADIUS server refused this login.'];
        } else {
            st = ['ok', 'fa-check-circle', 'Access-Accept', 'The RADIUS server accepted this login.'];
        }
        this.down('#result').setHtml(
            '<div class="rd-imp-status rd-imp-' + st[0] + '"><i class="x-fa ' + st[1] + '"></i> <b>' + st[2] + '</b> · ' + st[3] + '</div>' +
            card('req', 'Request attributes', sent, 'Nothing was sent.') +
            card(st[0], 'Reply attributes', got, 'No reply attributes.'));
    }
});
