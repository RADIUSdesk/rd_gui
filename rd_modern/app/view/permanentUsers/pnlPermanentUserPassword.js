/**
 * "Password" for Permanent users (Classic's Password manager, cPassword / frmPassword): a right-side
 * drawer over the list, meant for the front desk. It shows the user's current password so it can be
 * read out or copied, and sets a new one. The user can be changed in the drawer, as in Classic.
 * Not routed.
 *
 *   Rd.view.permanentUsers.pnlPermanentUserPassword.open({ id: 12, username: 'alice' });
 *
 * The validity (from / to) is shown, not edited here: the backend's change-password ignores
 * "always active", so it is changed in the user's own drawer (Account tab), where that works.
 */
Ext.define('Rd.view.permanentUsers.pnlPermanentUserPassword', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlPermanentUserPassword',

    statics: {
        open: function (o) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.permanentUsers.pnlPermanentUserPassword');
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
    cls         : 'rd-drawer rd-pwman',
    modal       : true,
    hideOnMaskTap: true,
    padding     : 0,
    width       : 520,
    maxWidth    : '100%',
    layout      : { type: 'vbox', align: 'stretch' },

    items: [{
        xtype       : 'component',
        itemId      : 'head',
        cls         : 'rd-d-head',
        html        : '<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-key"></i></div>' +
                      '<div class="who"><h3>Password</h3><div class="s">Permanent user · look up or change the password</div></div>' +
                      '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close"><svg class="i"><use href="#i-x"/></svg></button></div>'
    }, {
        xtype       : 'container',
        cls         : 'rd-d-body',
        flex        : 1,
        scrollable  : 'y',
        layout      : { type: 'vbox', align: 'stretch' },
        items: [{
            xtype       : 'combobox',
            itemId      : 'user',
            cls         : 'rd-field',
            label       : 'Username',
            labelAlign  : 'top',
            valueField  : 'id',
            displayField: 'username',
            queryMode   : 'remote',
            queryParam  : 'query',   // the backend's combo filter (username LIKE)
            minChars    : 1,
            forceSelection: true,
            clearable   : false,
            placeholder : 'Type to search',
            store       : {
                fields  : ['id', 'username'],
                pageSize: 25,
                proxy   : {
                    type    : 'ajax',
                    url     : '/cake4/rd_cake/permanent-users/index.json',
                    reader  : { type: 'json', rootProperty: 'items', totalProperty: 'totalCount' }
                }
            }
        }, {
            xtype: 'component', cls: 'rd-section-t', html: 'Current password'
        }, {
            xtype   : 'container',
            cls     : 'rd-pwrow',
            layout  : { type: 'hbox', align: 'center' },
            items: [{
                xtype   : 'component',
                itemId  : 'current',
                cls     : 'rd-pwman-cur mono',
                flex    : 1
            }, {
                xtype   : 'button',
                itemId  : 'copyBtn',
                cls     : 'rd-btn',
                iconCls : 'x-fa fa-copy',
                text    : 'Copy',
                disabled: true
            }]
        }, {
            xtype   : 'component',
            itemId  : 'validity',
            cls     : 'rd-hint'
        }, {
            xtype: 'component', cls: 'rd-section-t', html: 'Change password'
        }, {
            xtype   : 'container',
            cls     : 'rd-pwrow rd-fieldbtn',
            layout  : { type: 'hbox', align: 'start' },
            items: [{
                xtype       : 'textfield',
                itemId      : 'newPassword',
                cls         : 'rd-field rd-mono',
                flex        : 1,
                label       : 'New password',
                labelAlign  : 'top',
                errorTarget : 'under',
                clearable   : false,
                autoComplete: false,
                disabled    : true
            }, {
                xtype   : 'button',
                itemId  : 'setBtn',
                cls     : 'rd-btn primary',
                text    : 'Set password',
                disabled: true
            }]
        }]
    }, {
        xtype   : 'container',
        cls     : 'rd-d-foot',
        layout  : { type: 'hbox', align: 'center' },
        items: [
            { xtype: 'button', itemId: 'openBtn', cls: 'rd-btn ghost', text: 'Open user', iconCls: 'x-fa fa-user', disabled: true },
            { xtype: 'component', flex: 1 },
            { xtype: 'button', itemId: 'closeBtn', cls: 'rd-btn', text: 'Close' }
        ]
    }],

    initialize: function () {
        var me = this, user = me.down('#user');
        me.callParent();
        user.on('change', function () { if (!me.starting) { me.load(); } });
        me.down('#copyBtn').setHandler(function () { me.copy(); });
        me.down('#setBtn').setHandler(function () { me.setPassword(); });
        me.down('#newPassword').on('action', function () { me.setPassword(); });   // Enter
        me.down('#openBtn').setHandler(function () { me.openUser(); });
        me.down('#closeBtn').setHandler(function () { me.hide(); });
        me.down('#head').on('painted', function (c) {
            c.el.on('click', function () { me.hide(); }, null, { delegate: '[data-act=close]' });
        }, null, { single: true });
    },

    api: function () {
        return Rd.getApplication().getController('cPermanentUsers');
    },

    /** o: { id, username } of the selected row, or nothing for an empty form. */
    start: function (o) {
        var me = this, user = me.down('#user');
        me.starting = true;
        user.getStore().removeAll();
        if (o.id) {
            user.getStore().loadData([{ id: o.id, username: o.username }]);
            user.setValue(o.id);
        } else {
            user.setValue(null);
        }
        me.starting = false;
        me.load();
    },

    load: function () {
        var me = this, id = me.down('#user').getValue(), seq = me.seq = (me.seq || 0) + 1;
        me.password = null;
        me.down('#newPassword').setValue('');
        me.down('#newPassword').setError(null);
        ['#newPassword', '#setBtn', '#openBtn'].forEach(function (s) { me.down(s).setDisabled(!id); });
        me.down('#copyBtn').setDisabled(true);
        me.down('#validity').setHtml('');
        if (!id) {
            me.down('#current').setHtml('<span class="rd-muted">Pick the user first</span>');
            return;
        }
        me.down('#current').setHtml('<span class="rd-muted"><i class="x-fa fa-spinner fa-spin"></i> Fetching…</span>');
        me.api().viewPassword(id).then(function (r) {
            if (seq !== me.seq || me.destroyed) { return; }
            me.showPassword(r);
        }, function (err) {
            if (seq !== me.seq || me.destroyed) { return; }
            me.down('#current').setHtml('<span class="rd-pwman-bad">' + Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'Could not fetch the password')) + '</span>');
        });
    },

    showPassword: function (r) {
        var me = this, U = Rd.util.Ui,
            date = function (v) { var d = v && Ext.Date.parse(v, 'm/d/Y'); return d ? Ext.Date.format(d, 'j M Y') : ''; },
            from = date(r.activate), to = date(r.expire);
        if (r.value === false || r.value === null || r.value === undefined || r.value === '') {
            me.down('#current').setHtml('<span class="rd-muted">No password is stored for this user</span>');
        } else {
            me.password = String(r.value);
            me.down('#current').setHtml(U.esc(me.password));
            me.down('#copyBtn').setDisabled(false);
        }
        me.down('#validity').setHtml(!from && !to ? 'Always active.' :
            'Valid ' + (from ? 'from <b>' + from + '</b> ' : '') + (to ? 'until <b>' + to + '</b>' : '') + '. Change this in the user\'s Account tab.');
    },

    copy: function () {
        var pw = this.password;
        if (pw && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(pw).then(function () { Rd.util.Ui.toast('Password copied'); },
                function () { Rd.util.Ui.toast('Could not copy: select the password and copy it'); });
        } else {
            Rd.util.Ui.toast('Could not copy: select the password and copy it');
        }
    },

    setPassword: function () {
        var me = this, id = me.down('#user').getValue(), f = me.down('#newPassword'),
            pw = String(f.getValue() || '').trim(), btn = me.down('#setBtn');
        if (!id || btn.getDisabled()) { return; }
        if (pw.length < 4) {   // as Classic (minLength 4)
            f.setError(pw ? 'At least 4 characters' : 'Enter the new password');
            return;
        }
        f.setError(null);
        btn.setDisabled(true);
        me.api().changePassword(id, pw).then(function () {
            Rd.util.Ui.toast('Password changed');
            if (!me.destroyed && me.down('#user').getValue() === id) { me.load(); }
        }, function (err) {
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not change the password'));
        }).then(function () {
            if (!me.destroyed) { btn.setDisabled(!me.down('#user').getValue()); }
        });
    },

    openUser: function () {
        var id = this.down('#user').getValue();
        if (id) {
            this.hide();
            Rd.getApplication().getController('cPermanentUsers').redirectTo(this.api().itemHash(id));
        }
    }
});
