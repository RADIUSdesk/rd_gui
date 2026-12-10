/**
 * Session state shared by every controller: token, dashboard data, clouds.
 *
 * Uses the same backend calls and the same "Token" cookie as the Classic GUI,
 * so an existing Classic session carries over (and the other way round).
 * Every Ext.Ajax request (stores, forms, plain requests) gets token and cloud_id
 * added through Ext.Ajax extra params, exactly like the Classic GUI does.
 */
Ext.define('Rd.util.Session', {
    singleton   : true,

    urls: {
        branding    : '/cake4/rd_cake/dashboard/branding.json',
        login       : '/cake4/rd_cake/dashboard/authenticate.json',
        checkToken  : '/cake4/rd_cake/dashboard/check_token.json',
        clouds      : '/cake4/rd_cake/clouds/index-cmb.json'
    },

    data        : null,     // What authenticate / check_token returned (token, user, white_label, ...)
    clouds      : null,     // [{id, name}]
    cloudId     : null,
    cloudName   : null,
    wanted      : null,     // Hash to return to after login

    getToken: function () {
        return Ext.util.Cookies.get('Token');
    },

    /** Store a fresh login (or a re-checked token). */
    start: function (data) {
        var expires = new Date();
        expires.setDate(expires.getDate() + 1);
        this.data = data;
        Ext.util.Cookies.set('Token', data.token, expires, '/', null, false);
        this.applyParams();
    },

    end: function () {
        var me = this;
        me.data     = null;
        me.clouds   = null;
        me.cloudId  = null;
        me.cloudName= null;
        me.pending  = null;
        Ext.util.Cookies.clear('Token', '/');
        Ext.Ajax.setExtraParams({});
        // The next sign-in starts the side menu from the user's Compact view setting
        me.clearNavOverride();
    },

    /**
     * The side menu's ☰ choice for this browser tab (vcMain), or null: then the menu follows
     * the user's Compact view setting (data.compact).
     */
    navOverride: function () {
        try { return sessionStorage.getItem('rd-nav'); } catch (e) { return null; }
    },

    setNavOverride: function (v) {
        try { sessionStorage.setItem('rd-nav', v); } catch (e) { /* storage may be off */ }
    },

    /** Signing in or out: start from the Compact view setting again. */
    clearNavOverride: function () {
        try { sessionStorage.removeItem('rd-nav'); localStorage.removeItem('rd-nav'); } catch (e) { /* storage may be off */ }
    },

    applyParams: function () {
        var p = {};
        if (this.data && this.data.token) {
            p.token = this.data.token;
        }
        if (this.cloudId !== null && this.cloudId !== undefined) {
            p.cloud_id = this.cloudId;
        }
        Ext.Ajax.setExtraParams(p);
    },

    /**
     * Resolves when there is a valid token and the list of clouds is loaded.
     * Rejects (and clears the session) when the token is missing or no longer valid.
     */
    ensure: function () {
        var me = this, token, first;

        if (me.data && me.clouds) {
            return Ext.Promise.resolve(me.data);
        }
        if (me.pending) {
            return me.pending;
        }
        token = me.getToken();
        if (!me.data && !token) {
            return Ext.Promise.reject({ message: 'Not signed in' });
        }

        first = me.data ? Ext.Promise.resolve(me.data) :
            me.request(me.urls.checkToken, { token: token, auto_compact: false }).then(function (r) {
                me.start(r.data);
                return r.data;
            });

        me.pending = first.then(function () {
            return me.loadClouds();
        }).then(function () {
            me.pending = null;
            return me.data;
        }, function (err) {
            me.end();
            throw err;
        });
        return me.pending;
    },

    /** Promise wrapper around Ext.Ajax that resolves with the decoded JSON when success is true. */
    request: function (url, params, method, jsonData) {
        return new Ext.Promise(function (resolve, reject) {
            var cfg = {
                url     : url,
                method  : method || 'GET',
                success : function (response) {
                    var j = Ext.decode(response.responseText, true);
                    if (j && (j.success === true || (j.success === undefined && j.items))) {
                        resolve(j);
                    } else {
                        reject(j || { message: 'Unexpected reply from the server' });
                    }
                },
                failure : function (response) {
                    var j = Ext.decode(response.responseText || '', true);
                    reject(j || { message: response.status + ' ' + (response.statusText || 'Request failed'), status: response.status });
                }
            };
            if (params) {
                cfg.params = params;
            }
            if (jsonData) {
                cfg.jsonData = jsonData;
            }
            Ext.Ajax.request(cfg);
        });
    },

    /** The user's own timezone id (from authenticate), London (316) as in Classic when not set. */
    timezoneId: function () {
        return (this.data && this.data.user && this.data.user.timezone_id) || 316;
    },

    /** Timezones for the pickers, [{ id, name }] with readable names (cached: the list never changes). */
    loadTimezones: function () {
        var me = this;
        if (!me.timezones) {
            me.timezones = me.request('/cake4/rd_cake/utilities/timezones-index.json').then(function (r) {
                return (r.items || []).map(function (t) { return { id: t.id, name: String(t.name).replace(/_/g, ' ') }; });
            }, function () {
                me.timezones = null;
                return [];
            });
        }
        return me.timezones;
    },

    loadClouds: function () {
        var me = this;
        return me.request(me.urls.clouds).then(function (r) {
            var saved = null, pick;
            me.clouds = r.items || [];
            try { saved = localStorage.getItem('rd-cloud'); } catch (e) { /* storage may be off */ }
            // A cloud in the URL wins, then the Default cloud from Settings (as Classic does
            // after login), then the last cloud used in this browser, then the first one.
            pick = me.cloudById(me.cloudId) ||
                me.cloudById(me.data && me.data.user && me.data.user.cloud_id) ||
                me.cloudById(saved) || me.clouds[0];
            if (pick) {
                me.setCloud(pick.id);
            }
            return me.clouds;
        });
    },

    cloudById: function (id) {
        if (id === null || id === undefined) {
            return null;
        }
        return Ext.Array.findBy(this.clouds || [], function (c) {
            return String(c.id) === String(id);
        }) || null;
    },

    /** Switch the working cloud. Returns false for an unknown cloud id. */
    setCloud: function (id) {
        var me = this, c = me.cloudById(id), changed;
        if (!c) {
            return false;
        }
        changed = String(me.cloudId) !== String(c.id);
        me.cloudId  = c.id;
        me.cloudName= c.name;
        try { localStorage.setItem('rd-cloud', c.id); } catch (e) { /* storage may be off */ }
        me.applyParams();
        if (changed) {
            Ext.GlobalEvents.fireEvent('rdcloudchange', c);
        }
        return true;
    },

    username: function () {
        return (this.data && this.data.user && this.data.user.username) || '';
    },

    /**
     * Route guard used as the "before" handler of every secured route.
     * Pass the controller and the route's action object.
     */
    guard: function (controller, action) {
        var me = this, token = Ext.util.History.getToken();
        me.ensure().then(function () {
            action.resume();
        }, function () {
            me.wanted = token;
            action.stop();
            controller.redirectTo('login', { replace: true });
        });
    }
});
