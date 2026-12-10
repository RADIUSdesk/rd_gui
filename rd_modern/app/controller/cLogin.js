/**
 * #login: branding, sign in against the same endpoints as the Classic GUI,
 * then return to the hash the user originally asked for.
 */
Ext.define('Rd.controller.cLogin', {
    extend  : 'Ext.app.Controller',

    requires: [
        'Rd.view.login.pnlLogin'
    ],

    routes: {
        'login': 'onLogin'
    },

    control: {
        'pnlLogin #btnLogin': {
            tap     : 'doLogin'
        },
        'pnlLogin field': {
            action  : 'doLogin'     // Enter in username or password
        }
    },

    onLogin: function () {
        var me = this, S = Rd.util.Session;
        // Already signed in (or a Classic GUI token is present)? Skip the form.
        if (S.data || S.getToken()) {
            S.ensure().then(function () { me.goOn(); }, function () { me.showLogin(); });
            return;
        }
        me.showLogin();
    },

    showLogin: function () {
        var pnl = Ext.Viewport.down('pnlLogin'), S = Rd.util.Session;
        if (pnl) {
            return;
        }
        Ext.Viewport.removeAll(true, true);
        pnl = Ext.Viewport.add({ xtype: 'pnlLogin' });
        S.request(S.urls.branding).then(function (r) {
            if (!pnl.destroyed && r.data) {
                pnl.setBranding(r.data);
            }
        }, Ext.emptyFn);
        Ext.defer(function () {
            var f = !pnl.destroyed && pnl.down('field[name=username]');
            if (f) { f.focus(); }
        }, 150);
    },

    goOn: function () {
        var S = Rd.util.Session, t = S.wanted;
        S.wanted = null;
        this.redirectTo(t && t !== 'login' ? t : 'users', { replace: true });
    },

    doLogin: function (cmp) {
        var me      = this,
            S       = Rd.util.Session,
            pnl     = cmp.up('pnlLogin'),
            form    = pnl.down('#frmLogin'),
            btn     = pnl.down('#btnLogin'),
            msg     = pnl.down('#loginMsg'),
            v;

        if (btn.isDisabled() || !form.validate()) {
            return;
        }
        v = form.getValues();
        btn.disable();
        btn.setText('Signing in…');
        msg.setHtml('');

        S.request(S.urls.login, {
            username    : v.username,
            password    : v.password,
            auto_compact: false
        }, 'POST').then(function (r) {
            // A new sign-in: the side menu follows the Compact view setting (data.compact)
            S.clearNavOverride();
            S.start(r.data);
            return S.ensure();
        }).then(function () {
            me.goOn();
        }, function (err) {
            if (btn.destroyed) {
                return;
            }
            btn.enable();
            btn.setText('Sign in');
            Rd.util.Ui.markErrors(form, err);
            msg.setHtml(Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'Sign in failed')));
        });
    }
});
