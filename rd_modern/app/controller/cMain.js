/**
 * Application shell: creates pnlMain on demand, shows pages in it,
 * handles #users (no cloud given), unknown hashes and logout.
 */
Ext.define('Rd.controller.cMain', {
    extend  : 'Ext.app.Controller',

    requires: [
        'Rd.view.main.pnlMain'
    ],

    routes: {
        'users': {
            before  : 'beforeSecure',
            action  : 'onUsersCurrentCloud'
        }
    },

    listen: {
        global: {
            unmatchedroute: 'onUnmatchedRoute'
        }
    },

    beforeSecure: function () {
        Rd.util.Session.guard(this, arguments[arguments.length - 1]);
    },

    onUsersCurrentCloud: function () {
        var S = Rd.util.Session;
        if (S.cloudId === null || S.cloudId === undefined) {
            this.showShell().getController().showNoCloud();
            return;
        }
        this.redirectTo('cloud/' + S.cloudId + '/users', { replace: true });
    },

    onUnmatchedRoute: function (token) {
        Ext.log({ level: 'warn', msg: 'Unknown route: ' + token });
        this.redirectTo('users', { replace: true });
    },

    /** Make sure the shell is on screen (login replaces it) and return it. */
    showShell: function () {
        var main = Ext.Viewport.down('pnlMain');
        if (!main) {
            Ext.Viewport.removeAll(true, true);
            main = Ext.Viewport.add({ xtype: 'pnlMain' });
        }
        return main;
    },

    /** Show a page in the shell's card area. Returns the page component. */
    showPage: function (xtype, navId) {
        return this.showShell().getController().showPage(xtype, navId);
    },

    logout: function () {
        Rd.util.Session.end();
        Ext.Viewport.removeAll(true, true);
        this.redirectTo('login', { replace: true });
    }
});
