/**
 * Small rendering helpers shared by the views (pills, usage bars, toasts, dates).
 */
Ext.define('Rd.util.Ui', {
    singleton: true,

    STATES: {
        active      : ['ok',   'Active'],
        expired     : ['warn', 'Expired'],
        suspended   : ['warn', 'Suspended'],
        terminated  : ['bad',  'Terminated']
    },

    /**
     * "Online …" / "Offline …" with a dot. Online, the dot takes the admin state's colour as in
     * Classic (active green, suspended orange, terminated red, expired blue), so users who are
     * online while blocked stand out. stale: the NAS stopped sending accounting updates.
     */
    SEEN: {
        active      : ['active',     'Online and active'],
        suspended   : ['suspended',  'Online while suspended'],
        terminated  : ['terminated', 'Online while terminated'],
        expired     : ['expired',    'Online while expired']
    },

    seen: function (online, span, state, stale) {
        var s = this.SEEN[String(state || 'active').toLowerCase()] || this.SEEN.active, tip;
        if (!online) {
            return '<span class="rd-seen" title="Offline"><span class="rd-dot"></span>Offline ' + this.esc(span || '') + '</span>';
        }
        tip = s[1] + (stale ? ' · no accounting update for a while: the session may be stale' : '');
        return '<span class="rd-seen on ' + s[0] + (stale ? ' stale' : '') + '" title="' + this.esc(tip) + '"><span class="rd-dot"></span>' +
            (stale ? '<i class="x-fa fa-exclamation rd-stale-ic"></i>' : '') + 'Online ' + this.esc(span || '') + '</span>';
    },

    esc: function (s) {
        return Ext.String.htmlEncode(s === null || s === undefined ? '' : String(s));
    },

    initials: function (n) {
        return String(n || '?').trim().split(/[\s._@-]+/).map(function (s) {
            return s.charAt(0);
        }).slice(0, 2).join('').toUpperCase() || '?';
    },

    icon: function (name) {
        return '<svg class="i"><use href="#i-' + name + '"/></svg>';
    },

    displayName: function (d) {
        var n = [d.name, d.surname].filter(function (s) { return s; }).join(' ');
        return n || d.username || '';
    },

    /** Status shown in pills: the admin state only (enable/disable is no longer used in this GUI). */
    stateOf: function (d) {
        return String(d.admin_state || 'active').toLowerCase();
    },

    /** Voucher status pill: new green, used blue, depleted amber, expired red. */
    VSTATES: {
        'new'       : ['ok',   'New'],
        used        : ['info', 'Used'],
        depleted    : ['warn', 'Depleted'],
        expired     : ['bad',  'Expired']
    },

    vpill: function (status) {
        var s = this.VSTATES[status] || ['', Ext.String.capitalize(String(status || ''))];
        return '<span class="rd-pill ' + s[0] + '"><span class="rd-dot"></span>' + this.esc(s[1]) + '</span>';
    },

    pill: function (state) {
        var s = this.STATES[state] || ['', Ext.String.capitalize(String(state || ''))];
        return '<span class="rd-pill ' + s[0] + '"><span class="rd-dot"></span>' + this.esc(s[1]) + '</span>';
    },

    /** Usage bar from a percentage (null means no cap / no data). */
    usageHtml: function (pct, label, wide) {
        if (pct === null || pct === undefined || pct === '') {
            return '<span class="rd-muted">' + (label ? this.esc(label) : '—') + '</span>';
        }
        var p = Math.max(0, Math.min(100, parseFloat(pct) || 0)),
            cls = p >= 90 ? 'bad' : p >= 70 ? 'warn' : '';
        return '<div class="rd-usage' + (wide ? ' wide' : '') + '"><div class="rd-bar ' + cls + '"><span style="width:' + p + '%"></span></div>' +
            '<span class="num">' + this.esc(label || (Math.round(p) + '%')) + '</span></div>';
    },

    /** 1536 → "1.5 KB" (binary steps, like Classic's bytesToHuman). */
    bytes: function (v) {
        var n = parseFloat(v) || 0, u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'], i = 0;
        while (n >= 1024 && i < u.length - 1) {
            n /= 1024;
            i++;
        }
        // Whole numbers stay whole (axis labels: 25 MB, not 25.0 MB)
        return (i && n % 1 ? n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : Math.round(n)) + ' ' + u[i];
    },

    /** Seconds → "2d 4h", "3h 12m", "4m 10s". */
    duration: function (v) {
        var s = Math.max(0, parseInt(v, 10) || 0), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
            m = Math.floor(s % 3600 / 60), sec = s % 60;
        if (d) { return d + 'd ' + h + 'h'; }
        if (h) { return h + 'h ' + m + 'm'; }
        if (m) { return m + 'm ' + sec + 's'; }
        return sec + 's';
    },

    /** Accepts Date, 'Y-m-d', 'Y-m-d H:i:s' or ISO strings. */
    parseDate: function (v) {
        if (!v) {
            return null;
        }
        if (Ext.isDate(v)) {
            return v;
        }
        var s = String(v), d = Ext.Date.parse(s, 'Y-m-d H:i:s') || Ext.Date.parse(s, 'Y-m-d');
        if (!d && s.indexOf('T') === 10 && !isNaN(Date.parse(s))) {
            d = new Date(s);   // ISO with time and zone (e.g. last_contact): keep the time
        }
        d = d || Ext.Date.parse(s.substr(0, 10), 'Y-m-d');
        if (!d && !isNaN(Date.parse(s))) {
            d = new Date(s);
        }
        return d || null;
    },

    fmtDate: function (v, fmt) {
        var d = this.parseDate(v);
        return d ? Ext.Date.format(d, fmt || 'j M Y') : '';
    },

    /** Message out of a failed reply: message, or the field errors joined. */
    errorText: function (err, fallback) {
        if (!err) {
            return fallback || 'Something went wrong';
        }
        if (Ext.isString(err)) {
            return err;
        }
        var msg = err.message;
        if (msg && !Ext.isString(msg)) {
            msg = msg.message || Ext.encode(msg);
        }
        if (!msg && err.errors) {
            msg = Ext.Object.getValues(err.errors).join(' ');
        }
        return msg || fallback || 'Something went wrong';
    },

    /** Put the server's field errors on the matching fields of a container. */
    markErrors: function (container, err) {
        if (!err || !err.errors || !container) {
            return;
        }
        Ext.Object.each(err.errors, function (name, msg) {
            var f = container.down('field[name=' + name + ']');
            if (f && f.setError) {
                f.setError(Ext.isArray(msg) ? msg.join(' ') : (Ext.isObject(msg) ? Ext.Object.getValues(msg).join(' ') : msg));
            }
        });
    },

    /**
     * Ext.Msg.confirm that always shows above the user drawer. The message box is a
     * singleton created before the drawer, and tapping a drawer button brings the drawer
     * to the front again after the handler runs, so a plain toFront() is not enough.
     */
    confirm: function (title, msg, fn, scope) {
        Ext.Msg.setAlwaysOnTop(true);
        return Ext.Msg.confirm(title, msg, fn, scope);
    },

    toast: function (msg, undo) {
        var el = document.getElementById('rd-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'rd-toast';
            el.className = 'rd-toast';
            el.setAttribute('role', 'status');
            document.body.appendChild(el);
        }
        // Backend messages sometimes carry <br> (e.g. 'Could not update item<br> The name ...')
        msg = String(msg === null || msg === undefined ? '' : msg).replace(/\s*<br\s*\/?>\s*/gi, ': ');
        el.innerHTML = '<span>' + this.esc(msg) + '</span>' + (undo ? '<button type="button">Undo</button>' : '');
        el.classList.add('on');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(function () { el.classList.remove('on'); }, 4200);
        if (undo) {
            el.querySelector('button').onclick = function () { undo(); el.classList.remove('on'); };
        }
    }
});
