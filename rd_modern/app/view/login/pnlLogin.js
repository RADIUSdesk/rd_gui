/**
 * Full-screen sign-in. Branding (name, logo; a wallpaper other than the shipped one) comes from dashboard/branding.json.
 * The submit logic lives in Rd.controller.cLogin.
 */
Ext.define('Rd.view.login.pnlLogin', {
    extend  : 'Ext.Container',
    xtype   : 'pnlLogin',

    cls     : 'rd-login',
    layout  : { type: 'vbox', align: 'center', pack: 'center' },

    /**
     * The wallpaper RADIUSdesk ships with (config/RadiusDesk.php whitelabel.wallpaper, also the
     * default in WhiteLabelComponent). That one is not shown: the login has its own calm backdrop
     * from the theme tokens (.rd-login-bg in rd.css). A site that set another wallpaper gets it.
     */
    DEFAULT_WALLPAPER: '/cake4/rd_cake/img/wallpapers/1.jpg',

    isCustomWallpaper: function (url) {
        var path = String(url || '').trim().replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0];
        return !!path && path !== this.DEFAULT_WALLPAPER;
    },

    initialize: function () {
        this.callParent();
        this.el.insertFirst({ cls: 'rd-login-bg', 'aria-hidden': 'true', html: this.networkSvg() });
    },

    /**
     * A faint network of nodes and links (a nod to WiFi/RADIUS), the same on every load: points
     * from a seeded random walk on a loose grid, each linked to its near neighbours.
     */
    networkSvg: function () {
        var W = 1600, H = 1000, seed = 7, pts = [], lines = [], dots = [], x, y, i, j, dx, dy, d;
        function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
        for (y = 0; y <= H; y += 125) {
            for (x = 0; x <= W; x += 140) {
                pts.push([Math.round(x + (rnd() - 0.5) * 110), Math.round(y + (rnd() - 0.5) * 100), rnd()]);
            }
        }
        for (i = 0; i < pts.length; i++) {
            for (j = i + 1; j < pts.length; j++) {
                dx = pts[i][0] - pts[j][0]; dy = pts[i][1] - pts[j][1]; d = Math.sqrt(dx * dx + dy * dy);
                if (d < 185) {
                    lines.push('<line x1="' + pts[i][0] + '" y1="' + pts[i][1] + '" x2="' + pts[j][0] + '" y2="' + pts[j][1] + '" opacity="' + (1 - d / 185).toFixed(2) + '"/>');
                }
            }
            dots.push('<circle cx="' + pts[i][0] + '" cy="' + pts[i][1] + '" r="' + (pts[i][2] > 0.86 ? 4.5 : 2.2) + '"' +
                (pts[i][2] > 0.86 ? ' class="hub" style="animation-delay:-' + Math.round(pts[i][2] * 40) + 's"' : '') + '/>');
        }
        return '<svg class="rd-login-net" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">' +
            '<g class="l">' + lines.join('') + '</g><g class="n">' + dots.join('') + '</g></svg>';
    },

    items: [{
        xtype   : 'container',
        cls     : 'rd-login-card',
        width   : 380,
        layout  : { type: 'vbox', align: 'stretch' },
        items   : [{
            xtype   : 'component',
            itemId  : 'brand',
            cls     : 'rd-login-brand',
            html    : '<div class="mark"><svg class="i"><use href="#i-wifi"/></svg></div>' +
                      '<div><h1>RADIUSdesk</h1><p>Sign in to continue</p></div>'
        }, {
            xtype       : 'formpanel',
            itemId      : 'frmLogin',
            cls         : 'rd-login-form',
            padding     : 0,
            scrollable  : false,
            layout      : { type: 'vbox', align: 'stretch' },
            defaults    : { labelAlign: 'top', cls: 'rd-field', clearable: false, errorTarget: 'under' },
            items: [{
                xtype           : 'textfield',
                name            : 'username',
                label           : 'Username',
                required        : true,
                requiredMessage : 'Enter your username',
                autoCapitalize  : false,
                autoComplete    : true
            }, {
                xtype           : 'passwordfield',
                name            : 'password',
                label           : 'Password',
                required        : true,
                requiredMessage : 'Enter your password',
                revealable      : true
            }, {
                xtype   : 'component',
                itemId  : 'loginMsg',
                cls     : 'rd-login-msg'
            }, {
                xtype   : 'button',
                itemId  : 'btnLogin',
                cls     : 'rd-btn primary rd-login-btn',
                text    : 'Sign in'
            }]
        }]
    }, {
        xtype   : 'component',
        itemId  : 'footer',
        cls     : 'rd-login-foot',
        html    : 'RADIUSdesk'
    }],

    /** d: data from branding.json (hName, fName, imgActive, imgFile, wallpaper). */
    setBranding: function (d) {
        var U = Rd.util.Ui, name = d.hName || 'RADIUSdesk', logo;
        logo = d.imgActive && d.imgFile ?
            '<img class="logo" src="' + U.esc(d.imgFile) + '" alt="">' :
            '<div class="mark"><svg class="i"><use href="#i-wifi"/></svg></div>';
        this.down('#brand').setHtml(logo + '<div><h1>' + U.esc(name) + '</h1><p>Sign in to continue</p></div>');
        this.down('#footer').setHtml(U.esc(d.fName || name));
        if (this.isCustomWallpaper(d.wallpaper)) {
            this.addCls('has-wallpaper');
            this.setStyle({ backgroundImage: 'url("' + encodeURI(d.wallpaper) + '")' });
        }
        document.title = name;
    }
});
