/**
 * #settings: the logged-in user's own settings (the Classic GUI's top-right Settings window,
 * winDashboardSettings). Same endpoints and the same parameters as Classic:
 *   GET  dashboard/settings_view.json    → { data: { ...current values } }
 *   POST dashboard/settings_submit.json  ← the form fields (multipart when a logo file is sent)
 *
 * The drawer opens over the page that was showing; closing it goes back to that hash.
 * A deep link to #settings shows the users list underneath.
 */
Ext.define('Rd.controller.cSettings', {
    extend  : 'Ext.app.Controller',

    requires: [
        'Rd.view.settings.pnlSettings'
    ],

    config: {
        urlView     : '/cake4/rd_cake/dashboard/settings_view.json',
        urlSubmit   : '/cake4/rd_cake/dashboard/settings_submit.json',
        urlTimezones: '/cake4/rd_cake/utilities/timezones-index.json',
        urlRealms   : '/cake4/rd_cake/realms/index-cloud.json'
    },

    routes: {
        'settings': {
            before  : 'beforeSecure',
            action  : 'onSettings'
        }
    },

    /** Hash to return to when the drawer closes (set by the user menu before routing here). */
    backHash: null,

    init: function () {
        // Leaving #settings any other way (back button, a link): just hide the drawer
        Ext.util.History.on('change', function (token) {
            var d = Rd.view.settings.pnlSettings.instance;
            if (token !== 'settings' && d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        });
    },

    beforeSecure: function () {
        Rd.util.Session.guard(this, arguments[arguments.length - 1]);
    },

    /** From the user menu: remember where we are, then route. */
    open: function () {
        var cur = Ext.util.History.getToken();
        if (cur && cur !== 'settings') {
            this.backHash = cur;
        }
        this.redirectTo('settings');
    },

    onSettings: function () {
        var main = Rd.getApplication().getController('cMain'), shell = main.showShell(),
            pu = Rd.getApplication().getController('cPermanentUsers');
        // Deep link (nothing on screen yet): put the users list underneath
        if (!shell.getController().hasPage()) {
            if (pu.showList(Rd.util.Session.cloudId)) {
                this.backHash = this.backHash || pu.listHash();
            }
        }
        Rd.view.settings.pnlSettings.open();
    },

    close: function () {
        var back = this.backHash || Rd.getApplication().getController('cPermanentUsers').listHash();
        this.backHash = null;
        this.redirectTo(back);
    },

    // ---------------------------------------------------------------- API

    load: function () {
        var me = this, S = Rd.util.Session;
        return Ext.Promise.all([
            S.request(me.getUrlView()),
            S.request(me.getUrlTimezones()).then(function (r) { return r.items || []; }, function () { return []; })
        ]).then(function (res) {
            return { data: res[0].data || {}, timezones: res[1] };
        });
    },

    /** Realms of a cloud for the Default realm field (Classic cmbRealm with allOption). */
    loadRealms: function (cloudId) {
        return Rd.util.Session.request(this.getUrlRealms(), { settings_cloud_id: cloudId, all_option: true })
            .then(function (r) { return r.items || []; }, function () { return []; });
    },

    /**
     * params: plain object (arrays repeat their key, like a form). file: optional File for the logo.
     * Without a file this is a normal form POST; with one it is multipart, like the Classic form.
     */
    save: function (params, file) {
        var me = this, S = Rd.util.Session, fd, url;
        if (!file) {
            return S.request(me.getUrlSubmit(), params, 'POST');
        }
        fd = new FormData();
        Ext.Object.each(params, function (k, v) {
            (Ext.isArray(v) ? v : [v]).forEach(function (x) { fd.append(k, x); });
        });
        fd.append('wl_img_file_upload', file);
        url = me.getUrlSubmit() + '?' + Ext.Object.toQueryString(Ext.Ajax.getExtraParams() || {});
        return new Ext.Promise(function (resolve, reject) {
            var x = new XMLHttpRequest();
            x.open('POST', url);
            x.onload = function () {
                // The backend may wrap the JSON in an HTML page (ext_file_upload layout)
                var t = x.responseText || '', m = t.match(/\{[\s\S]*\}/), j = m ? Ext.decode(m[0], true) : null;
                if (x.status === 200 && j && j.success) {
                    resolve(j);
                } else {
                    reject(j || { message: x.status + ' ' + (x.statusText || 'Upload failed') });
                }
            };
            x.onerror = function () { reject({ message: 'Upload failed' }); };
            x.send(fd);
        });
    }
});
