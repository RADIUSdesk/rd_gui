/**
 * Passpoint profile page (Rd.view.realms.pnlRealmPasspoint). Loads the realm's profile,
 * edits it, and saves it whole (the backend replaces the RCOI and NAI realm lists on each
 * save). Everything is checked here first, as a save that fails part way can leave the
 * lists short (see Rd.controller.cRealmPasspoint).
 */
Ext.define('Rd.view.realms.vcRealmPasspoint', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcRealmPasspoint',

    TEXT: ['name', 'domain_name', 'anonymous_realm', 'domain_suffix_match', 'ca_cert'],

    api: function () {
        return Rd.getApplication().getController('cRealmPasspoint');
    },

    P: function () {
        return Rd.view.realms.pnlRealmPasspoint;
    },

    field: function (name) {
        return this.lookup('form').down('field[name=' + name + ']');
    },

    // ------------------------------------------------------------ Load

    /** The route picked a realm (cRealmSub). */
    showRealm: function (realm) {
        var me = this, api = me.api(), view = me.getView(), token = {};
        me.realm = realm;
        me.loadToken = token;
        me.renderHead();
        view.setMasked({ xtype: 'loadmask', message: 'Loading…' });
        Ext.Promise.all([realm.loading, api.view(realm.id), api.userCount().then(null, function () { return null; })]).then(function (res) {
            if (me.loadToken !== token || view.destroyed) { return; }
            view.setMasked(false);
            if (realm.missing) {
                Rd.util.Ui.toast('This cloud has no realm ' + realm.id);
                me.redirectTo(Rd.getApplication().getController('cRealms').listHash(), { replace: true });
                return;
            }
            me.profile = res[1];
            me.users = res[2];
            me.fill(me.profile);
            me.renderHead();
        }, function (err) {
            if (me.loadToken !== token || view.destroyed) { return; }
            view.setMasked(false);
            Rd.util.Ui.toast(Rd.util.Ui.errorText(err, 'Could not load the Passpoint profile'));
        });
    },

    fill: function (d) {
        var me = this;
        me.loading = true;
        d = d || {};
        me.TEXT.forEach(function (k) {
            var f = me.field(k);
            f.setValue(d[k] || '');
            f.setError(null);
        });
        me.field('eap_method').setValue(d.eap_method === 'ttls_pap' ? 'ttls_pap' : 'ttls_mschap');
        me.lookup('rcoiList').removeAll(true, true);
        me.lookup('naiList').removeAll(true, true);
        (d.realm_passpoint_rcois || []).forEach(function (r) { me.addRcoi(r.name, r.rcoi_id); });
        (d.realm_passpoint_nai_realms || []).forEach(function (n) { me.addNai(n.name); });
        me.loading = false;
        me.setDirty(false);
        me.sync();
    },

    // ------------------------------------------------------------ Lists

    rowCfg: function (fields, kind) {
        var me = this;
        return {
            xtype   : 'container',
            cls     : 'rd-pp-row',
            rdKind  : kind,
            layout  : { type: 'hbox', align: 'start' },
            defaults: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false,
                listeners: { change: function () { me.markDirty(); } } },
            items   : fields.concat([{
                xtype   : 'button',
                cls     : 'rd-iconbtn rd-pp-del',
                iconCls : 'x-fa fa-times',
                tooltip : 'Remove',
                handler : function (b) {
                    b.up('container[rdKind]').destroy();
                    me.markDirty();
                }
            }])
        };
    },

    addRcoi: function (name, oi) {
        var me = this, P = me.P();
        return me.lookup('rcoiList').add(me.rowCfg([{
            xtype: 'textfield', rdRole: 'name', placeholder: 'Name (e.g. OpenRoaming)', value: name || '', flex: 1, maxLength: 100,
            required: true, requiredMessage: 'Give it a name'
        }, {
            xtype: 'textfield', rdRole: 'oi', placeholder: 'OI in hex', value: oi || '', width: 220, cls: 'rd-field rd-mono', maxLength: 100,
            required: true, requiredMessage: 'Enter the OI',
            validators: function (v) {
                v = String(v || '').replace(/[\s:.-]/g, '');
                return !v || P.RCOI_RE.test(v) ? true : 'Hex, 6 to 30 digits (3 to 15 bytes)';
            }
        }], 'rcoi'));
    },

    addNai: function (name) {
        var me = this, P = me.P();
        return me.lookup('naiList').add(me.rowCfg([{
            xtype: 'textfield', rdRole: 'name', placeholder: 'e.g. example.com', value: name || '', flex: 1, cls: 'rd-field rd-mono', maxLength: 64,
            required: true, requiredMessage: 'Enter the realm',
            validators: function (v) { return P.domain(v); }
        }], 'nai'));
    },

    onAddRcoi: function () {
        var row = this.addRcoi();
        this.markDirty();
        Ext.defer(function () { row.down('textfield').focus(); }, 50);
    },

    onAddNai: function () {
        var row = this.addNai();
        this.markDirty();
        Ext.defer(function () { row.down('textfield').focus(); }, 50);
    },

    rows: function (ref) {
        return this.lookup(ref).query('container[rdKind]');
    },

    rcois: function () {
        return this.rows('rcoiList').map(function (r) {
            return {
                name    : String(r.down('[rdRole=name]').getValue() || '').trim(),
                rcoi_id : String(r.down('[rdRole=oi]').getValue() || '').replace(/[\s:.-]/g, '').toUpperCase()
            };
        });
    },

    nais: function () {
        return this.rows('naiList').map(function (r) { return String(r.down('[rdRole=name]').getValue() || '').trim(); });
    },

    // ------------------------------------------------------------ Rendering

    renderHead: function () {
        var me = this, U = Rd.util.Ui, S = Rd.util.Session, r = me.realm || {}, p = me.profile, sub;
        sub = p ? 'Set up · changed ' + U.esc(U.fmtDate(p.modified, 'j M Y H:i')) : 'Not set up yet';
        if (me.users !== null && me.users !== undefined) {
            sub += ' · ' + me.users + ' permanent user' + (me.users === 1 ? '' : 's') + ' in this realm can install it';
        }
        me.lookup('head').setHtml('<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#cloud/' + S.cloudId + '/realms">Realms</a>' +
            (r.name ? ' › <a href="#cloud/' + S.cloudId + '/realms/' + r.id + '">' + U.esc(r.name) + '</a>' : '') + '</div>' +
            '<h1>Passpoint' + (r.name ? ' of ' + U.esc(r.name) : '') + '</h1><p>' + sub + '</p>');
        me.lookup('note').setHtml('Hotspot 2.0 profile for the permanent users of this realm. They install it on Android or Apple devices from their Connect page, ' +
            'after which their phones join matching hotspots by themselves with their RADIUSdesk username and password.');
        me.lookup('note').setHidden(false);
        me.lookup('saveBtn').setText(p ? 'Save profile' : 'Create profile');
    },

    /** Hints that follow the fields. */
    sync: function () {
        var me = this, U = Rd.util.Ui, P = me.P(), anon = String(me.lookup('anon').getValue() || '').trim(),
            certs = P.pems(me.lookup('ca').getValue()), sfx = P.splitList(me.lookup('suffix').getValue());
        me.lookup('anonHint').setHtml('Outer identity: <span class="mono">anonymous@' + U.esc(anon || 'realm') + '</span>' +
            (sfx.length ? ' · the server certificate must be for ' + sfx.map(function (s) { return '<span class="mono">' + U.esc(s) + '</span>'; }).join(' or ') :
                ' · leave Server name match empty to trust any server the CA signed'));
        me.lookup('caHint').setHtml(certs.length ? certs.length + ' certificate' + (certs.length === 1 ? '' : 's') + ' pasted. ' +
            'Android profiles carry it; Apple profiles do not (yet), so Apple devices check the server by name only.' :
            'The CA that signed the RADIUS server\'s certificate, as PEM text.');
        me.lookup('matchWarn').setHidden(!!(me.rows('rcoiList').length || me.rows('naiList').length));
    },

    // ------------------------------------------------------------ Dirty

    markDirty: function () {
        if (this.loading) { return; }
        this.setDirty(true);
        this.sync();
    },

    setDirty: function (on) {
        this.dirty = on;
        this.lookup('dirtyFlag').setHidden(!on);
        this.lookup('revertBtn').setDisabled(!on);
        this.lookup('status').setHtml(on ? '' : (this.profile ? 'Saved.' : 'Nothing saved yet.'));
    },

    onRevert: function () {
        this.fill(this.profile);
    },

    onBack: function () {
        this.redirectTo(Rd.getApplication().getController('cRealms').listHash());
    },

    // ------------------------------------------------------------ Save

    validate: function () {
        var me = this, bad = null, dupe = function (list, key, msg) {
            var seen = {};
            list.forEach(function (row, i) {
                var k = key(row).toLowerCase();
                if (bad || !k) { return; }
                if (seen[k]) {
                    bad = msg.field(i);
                    bad.setError(msg.text);
                }
                seen[k] = true;
            });
        }, rcoiRows = me.rows('rcoiList'), naiRows = me.rows('naiList');
        me.lookup('form').getFields(false).forEach(function (f) {
            if (bad || !f.validate) { return; }
            if (!f.validate()) { bad = f; }
        });
        if (!bad) { dupe(me.rcois(), function (r) { return r.name; }, { text: 'Used twice', field: function (i) { return rcoiRows[i].down('[rdRole=name]'); } }); }
        if (!bad) { dupe(me.rcois(), function (r) { return r.rcoi_id; }, { text: 'Used twice', field: function (i) { return rcoiRows[i].down('[rdRole=oi]'); } }); }
        if (!bad) { dupe(me.nais().map(function (n) { return { n: n }; }), function (r) { return r.n; }, { text: 'Used twice', field: function (i) { return naiRows[i].down('[rdRole=name]'); } }); }
        if (bad) {
            bad.focus();
            Rd.util.Ui.toast('Check the marked field');
        }
        return !bad;
    },

    onSave: function () {
        var me = this, U = Rd.util.Ui, P = me.P(), view = me.getView(), p = {}, rcois, nais;
        if (!me.realm || !me.validate()) { return; }
        me.TEXT.forEach(function (k) { p[k] = String(me.field(k).getValue() || '').trim(); });
        p.eap_method = me.field('eap_method').getValue();
        p.domain_suffix_match = P.splitList(p.domain_suffix_match).join(',');
        p.ca_cert = P.pems(p.ca_cert).map(function (c) {
            return '-----BEGIN CERTIFICATE-----\n' + c.b64.match(/.{1,64}/g).join('\n') + '\n-----END CERTIFICATE-----';
        }).join('\n');
        rcois = me.rcois();
        nais = me.nais();
        view.setMasked({ xtype: 'loadmask', message: 'Saving…' });
        me.api().save(p, rcois, nais).then(function () {
            return me.api().view();
        }).then(function (d) {
            view.setMasked(false);
            U.toast((me.profile ? 'Saved' : 'Created') + ' the Passpoint profile of ' + (me.realm.name || 'this realm'));
            me.profile = d;
            me.fill(d);
            me.renderHead();
        }, function (err) {
            view.setMasked(false);
            U.markErrors(me.lookup('form'), err);
            U.toast(err && err.errors && Ext.Object.getSize(err.errors) ?
                'Could not save: ' + String(Ext.Object.getValues(err.errors)[0]).trim() : U.errorText(err, 'Could not save the profile'));
            // The backend may have saved part of it: show what it has now
            me.api().view().then(function (d) { if (d) { me.profile = d; me.renderHead(); } });
        });
    }
});
