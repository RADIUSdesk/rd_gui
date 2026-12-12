Ext.define('Rd.view.main.vcMain', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMain',

    /** Nav entries. Only these are ported so far; the rest stay in the Classic GUI. */
    NAV: [
        { group: 'Users' },
        { id: 'users', text: 'Permanent users', icon: 'users', href: '#users' },
        { id: 'vouchers', text: 'Vouchers', icon: 'ticket', href: '#vouchers' },
        { id: 'activity', text: 'Activity monitor', icon: 'pulse', href: '#activity' },
        { group: 'RADIUS' },
        { id: 'radius-clients', text: 'RADIUS clients', icon: 'router', href: '#radius-clients' },
        { id: 'nas', text: 'NAS', icon: 'server', href: '#nas' },
        { id: 'realms', text: 'Realms', icon: 'realm', href: '#realms' },
        { id: 'profiles', text: 'Profiles', icon: 'sliders', href: '#profiles' },
        { id: 'profile-components', text: 'Profile components', icon: 'puzzle', href: '#profile-components' },
        { group: 'Networks' },
        { id: 'meshes', text: 'Mesh networks', icon: 'mesh', href: '#meshes' },
        { id: 'ap-profiles', text: 'AP profiles', icon: 'ap', href: '#ap-profiles' }
    ],

    init: function () {
        var me = this, S = Rd.util.Session;
        me.renderNav(null);
        me.fillClouds();
        me.lookup('userBtn').setText(Rd.util.Ui.esc(S.username()) || 'Account');
        me.applyTheme(me.storedTheme());
        me.applyBranding();
        me.setNavCollapsed(me.startNavCollapsed(), true);
        Ext.on('rdcompact', me.onCompactSetting, me);
        Ext.on('rdcloudchange', me.onCloudChanged, me);
        Ext.on('rdbranding', me.applyBranding, me);
        me.mql = window.matchMedia('(prefers-color-scheme: dark)');
        me.onSystemTheme = function () { me.applyTheme(); };
        me.mql.addEventListener('change', me.onSystemTheme);
    },

    destroy: function () {
        Ext.un('rdcloudchange', this.onCloudChanged, this);
        Ext.un('rdbranding', this.applyBranding, this);
        Ext.un('rdcompact', this.onCompactSetting, this);
        if (this.mql) {
            this.mql.removeEventListener('change', this.onSystemTheme);
        }
        document.title = 'RADIUSdesk';
        this.callParent();
    },

    // ------------------------------------------------------------ White label

    /**
     * White label, as Classic's dashboard header uses it (data.white_label from check_token,
     * refreshed from settings_submit after a save):
     *   hName           brand name in the nav rail + browser tab title
     *   imgActive/imgFile  logo in front of the name (else the RADIUSdesk mark)
     *   hBg / hFg       the top bar becomes a brand strip in these colours
     *   fName           small footer text at the bottom of the nav rail
     * The backend always sends one (the site default is RADIUSdesk, white on blue text),
     * and falls back to root's settings for users without their own.
     */
    applyBranding: function () {
        var me = this, U = Rd.util.Ui, S = Rd.util.Session,
            wl = (S.data && S.data.white_label) || {}, on = !!wl.active,
            name = (on && wl.hName) || 'RADIUSdesk', logo;
        logo = on && wl.imgActive && wl.imgFile ?
            '<img class="logo" src="' + U.esc(wl.imgFile) + '" alt="">' :
            '<div class="mark"><svg class="i"><use href="#i-wifi"/></svg></div>';
        me.lookup('brand').setHtml('<button type="button" class="rd-navtoggle" data-act="navtoggle">' + U.icon('menu') + '</button>' +
            logo + '<span class="label" title="' + U.esc(name) + '">' + U.esc(name) + '</span>');
        me.syncNavToggle();
        me.lookup('navFoot').setHtml(on && wl.fName ? U.esc(wl.fName) : '');
        me.lookup('navFoot').setHidden(!(on && wl.fName));
        document.title = name;
        me.wl = on ? wl : null;
        me.applyStrip();
    },

    /**
     * Colour the top bar with hBg/hFg. In dark mode only a dark hBg is used, so a white
     * Classic header doesn't put a bright bar on a dark page. If hFg is hard to read on hBg,
     * black or white text is used instead.
     */
    applyStrip: function () {
        var me = this, el = me.getView().el, wl = me.wl, bg, fg, use;
        if (!el) {
            return;
        }
        bg = wl && me.hex(wl.hBg);
        fg = wl && me.hex(wl.hFg);
        use = !!bg && (!me.isDark() || me.lum(bg) < 0.3);
        el.toggleCls('rd-wl', use);
        if (!use) {
            return;
        }
        if (!fg || me.contrast(bg, fg) < 3) {
            fg = me.contrast(bg, '#ffffff') >= me.contrast(bg, '#111a2e') ? '#ffffff' : '#111a2e';
        }
        el.dom.style.setProperty('--wl-bg', bg);
        el.dom.style.setProperty('--wl-fg', fg);
        el.dom.style.setProperty('--wl-hover', me.lum(bg) < 0.4 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.06)');
    },

    /** '#fff' / 'fff' / '#005691' -> '#rrggbb', or null. */
    hex: function (c) {
        var m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '').trim());
        if (!m) {
            return null;
        }
        c = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
        return '#' + c.toLowerCase();
    },

    lum: function (h) {
        var v = [1, 3, 5].map(function (i) {
            var x = parseInt(h.substr(i, 2), 16) / 255;
            return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    },

    contrast: function (a, b) {
        var x = this.lum(a), y = this.lum(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    },

    isDark: function () {
        var root = document.documentElement;
        return root.getAttribute('data-theme') === 'dark' ||
            (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    },

    renderNav: function (current) {
        var html = this.NAV.map(function (n) {
            if (n.group) {
                return '<div class="rd-nav-group">' + Rd.util.Ui.esc(n.group) + '</div>';
            }
            return '<a class="rd-nav-link' + (n.id === current ? ' is-current' : '') + '" href="' + n.href + '" title="' + n.text + '">' +
                Rd.util.Ui.icon(n.icon) + '<span class="label">' + Rd.util.Ui.esc(n.text) + '</span></a>';
        }).join('');
        this.lookup('navlist').setHtml(html);
    },

    fillClouds: function () {
        var me = this, S = Rd.util.Session, btn = me.lookup('cloudBtn'), menu = btn.getMenu();
        menu.removeAll(true);
        (S.clouds || []).forEach(function (c) {
            menu.add({
                text    : Rd.util.Ui.esc(c.name),
                cloudId : c.id,
                iconCls : String(c.id) === String(S.cloudId) ? 'x-fa fa-check' : '',
                handler : me.onCloudPick,
                scope   : me
            });
        });
        btn.setText(Rd.util.Ui.esc(S.cloudName || 'No cloud'));
        btn.setDisabled(!(S.clouds && S.clouds.length > 1));
    },

    onCloudPick: function (item) {
        // The route switches the cloud, so the URL always says which cloud you are in.
        this.redirectTo('cloud/' + item.cloudId + '/' + (this.section || 'users'));
    },

    onCloudChanged: function () {
        this.fillClouds();
    },

    showPage: function (xtype, navId) {
        var cards = this.lookup('cards'), view = cards.child(xtype);
        if (!view) {
            view = cards.add({ xtype: xtype });
        }
        cards.setActiveItem(view);
        this.section = navId;
        this.renderNav(navId);
        return view;
    },

    showNoCloud: function () {
        var cards = this.lookup('cards'), view = cards.child('#noCloud');
        if (!view) {
            view = cards.add({
                xtype   : 'component',
                itemId  : 'noCloud',
                cls     : 'rd-page',
                html    : '<div class="rd-wrap"><section class="rd-panel rd-placeholder"><h2>No cloud yet</h2>' +
                          '<p>Your account has no clouds. Create one in the <a href="../rd/">Classic GUI</a> first.</p></section></div>'
            });
        }
        cards.setActiveItem(view);
    },

    hasPage: function () {
        return !!this.lookup('cards').getActiveItem();
    },

    onSettings: function () {
        Rd.getApplication().getController('cSettings').open();
    },

    onLogout: function () {
        Rd.getApplication().getController('cMain').logout();
    },

    // ------------------------------------------------------------ Nav rail: full or icons only

    NAV_WIDE    : 232,
    NAV_NARROW  : 64,

    /**
     * How the rail starts: the user's "Compact view" setting (Settings → Overview; Classic
     * also folds its menu to icons with it), which check_token / login send as data.compact,
     * so it follows the user to every browser. The menu button changes it for this browser
     * tab until sign out (sessionStorage), without changing the setting.
     */
    startNavCollapsed: function () {
        var o = Rd.util.Session.navOverride();
        if (o) {
            return o === 'collapsed';
        }
        return !!(Rd.util.Session.data && Rd.util.Session.data.compact);
    },

    onNavToggle: function () {
        var on = !this.navCollapsed;
        this.setNavCollapsed(on);
        Rd.util.Session.setNavOverride(on ? 'collapsed' : 'expanded');
    },

    /** Settings saved with another Compact view: follow it (and drop this tab's own choice). */
    onCompactSetting: function (on) {
        Rd.util.Session.clearNavOverride();
        this.setNavCollapsed(!!on);
    },

    /**
     * Folded: icons only (each link keeps its name as a tooltip), group names become thin
     * lines, the brand shows only the menu button.
     */
    setNavCollapsed: function (on, quiet) {
        var me = this, view = me.getView();
        me.navCollapsed = !!on;
        view.toggleCls('rd-nav-collapsed', me.navCollapsed);
        if (quiet) {
            view.addCls('rd-nav-still');     // No width animation on the first paint
            Ext.defer(function () { if (!view.destroyed) { view.removeCls('rd-nav-still'); } }, 50);
        }
        me.lookup('nav').setWidth(me.navCollapsed ? me.NAV_NARROW : me.NAV_WIDE);
        me.syncNavToggle();
        // Grids and charts size themselves to the space they get
        Ext.defer(function () { if (!view.destroyed) { Ext.Viewport.updateLayout && Ext.Viewport.updateLayout(); window.dispatchEvent(new Event('resize')); } }, 220);
    },

    syncNavToggle: function () {
        var b = this.lookup('brand').el && this.lookup('brand').el.dom.querySelector('[data-act=navtoggle]'),
            t = this.navCollapsed ? 'Expand menu' : 'Collapse menu';
        if (b) {
            b.setAttribute('title', t);
            b.setAttribute('aria-label', t);
            b.setAttribute('aria-expanded', this.navCollapsed ? 'false' : 'true');
        }
    },

    storedTheme: function () {
        try { return localStorage.getItem('rd-theme'); } catch (e) { return null; }
    },

    onThemeToggle: function () {
        var root = document.documentElement,
            cur  = root.getAttribute('data-theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
            next = cur === 'dark' ? 'light' : 'dark';
        this.applyTheme(next);
        try { localStorage.setItem('rd-theme', next); } catch (e) { /* storage may be off */ }
    },

    applyTheme: function (t) {
        var root = document.documentElement, dark;
        if (t) {
            root.setAttribute('data-theme', t);
        }
        dark = this.isDark();
        this.lookup('themeBtn').setIconCls(dark ? 'x-fa fa-sun' : 'x-fa fa-moon');
        if (this.wl !== undefined) {
            this.applyStrip();
        }
        // Charts draw with colours read from the CSS: tell them to redraw
        Ext.fireEvent('rdtheme', dark);
    }
});
