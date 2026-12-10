/**
 * RADIUS → Realms → Passpoint (Hotspot 2.0) profile of one realm: a form page (Classic's
 * pnlRealmPasspointProfile). Sections: Profile, Network matching (RCOIs and NAI realms),
 * Authentication. Logic in vcRealmPasspoint.
 */
Ext.define('Rd.view.realms.pnlRealmPasspoint', {
    extend      : 'Ext.Container',
    xtype       : 'pnlRealmPasspoint',

    requires    : [
        'Rd.view.realms.vcRealmPasspoint'
    ],

    controller  : 'vcRealmPasspoint',
    cls         : 'rd-passpoint',
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    statics: {
        DOMAIN_RE: /^(?=.{1,128}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/i,
        RCOI_RE: /^([0-9a-f]{2}){3,15}$/i,

        domain: function (v) {
            v = String(v || '').trim();
            return !v || Rd.view.realms.pnlRealmPasspoint.DOMAIN_RE.test(v) ? true : 'A domain name, like example.com';
        },

        /** "a.com, b.com" → ['a.com', 'b.com'] */
        splitList: function (v) {
            return String(v || '').split(/[,;\s]+/).map(function (s) { return s.trim(); }).filter(Boolean);
        },

        suffixes: function (v) {
            var P = Rd.view.realms.pnlRealmPasspoint, bad = P.splitList(v).filter(function (d) { return !P.DOMAIN_RE.test(d); });
            return bad.length ? 'Not a domain name: ' + bad[0] : true;
        },

        /** The PEM certificates in a text: [{ b64 }]. */
        pems: function (v) {
            var out = [], re = /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g, m;
            while ((m = re.exec(String(v || '')))) {
                out.push({ b64: m[1].replace(/\s+/g, '') });
            }
            return out;
        },

        cert: function (v) {
            var P = Rd.view.realms.pnlRealmPasspoint, list, rest;
            v = String(v || '').trim();
            if (!v) { return true; }
            list = P.pems(v);
            if (!list.length) { return 'Paste a PEM certificate: -----BEGIN CERTIFICATE----- … -----END CERTIFICATE-----'; }
            if (list.some(function (c) { return !/^[A-Za-z0-9+\/]+={0,2}$/.test(c.b64) || c.b64.length < 200; })) {
                return 'A certificate here is cut short or has characters that do not belong in it';
            }
            rest = v.replace(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g, '').trim();
            return rest ? 'Only certificates please: there is other text in here' : true;
        }
    },

    buildItems: function () {
        var V = Rd.view.realms.pnlRealmPasspoint, F = { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false, autoComplete: false, autoCapitalize: false,
                listeners: { change: 'markDirty' } },
            section = function (title, sub, items, extra) {
                return Ext.apply({
                    xtype   : 'container',
                    cls     : 'rd-panel',
                    layout  : 'auto',
                    items   : [{
                        xtype: 'component', cls: 'rd-panel-h', html: '<h2>' + title + '</h2>' + (sub ? '<span class="sub">' + sub + '</span>' : '')
                    }, {
                        xtype: 'container', cls: 'rd-panel-b', layout: 'auto', items: items
                    }]
                }, extra);
            },
            grid = function (items) { return { xtype: 'container', cls: 'rd-form2', layout: 'auto', defaults: F, items: items }; },
            list = function (ref, addText, handler, hint) {
                return [{
                    xtype: 'container', reference: ref, cls: 'rd-pp-list', layout: 'auto'
                }, {
                    xtype: 'container', layout: { type: 'hbox', align: 'center' }, margin: '8 0 0 0',
                    items: [
                        { xtype: 'button', cls: 'rd-btn ghost', iconCls: 'x-fa fa-plus', text: addText, handler: handler },
                        { xtype: 'component', cls: 'rd-hint', flex: 1, margin: '0 0 0 12', html: hint }
                    ]
                }];
            };

        return [{
            xtype       : 'container',
            reference   : 'scroller',
            cls         : 'rd-page',
            flex        : 1,
            scrollable  : 'y',
            layout      : 'auto',
            items: [{
            xtype   : 'container',
            cls     : 'rd-wrap',
            layout  : 'auto',
            items: [{
                xtype   : 'container',
                cls     : 'rd-pagehead',
                layout  : { type: 'hbox', align: 'end' },
                items: [{
                    xtype       : 'component',
                    reference   : 'head',
                    flex        : 1,
                    html        : '<div class="rd-crumb">&nbsp;</div><h1>Passpoint</h1><p>&nbsp;</p>'
                }, {
                    xtype       : 'container',
                    cls         : 'rd-actions',
                    layout      : { type: 'hbox', align: 'center' },
                    items       : [{ xtype: 'button', cls: 'rd-btn ghost', iconCls: 'x-fa fa-arrow-left', text: 'Realms', handler: 'onBack' }]
                }]
            }, {
                xtype       : 'component',
                reference   : 'note',
                cls         : 'rd-note info',
                hidden      : true
            }, {
                xtype       : 'formpanel',
                reference   : 'form',
                cls         : 'rd-pp-form',
                layout      : 'auto',
                padding     : 0,
                scrollable  : false,
                items: [section('Profile', 'What phones show and which home network they belong to', [grid([{
                    xtype           : 'textfield',
                    name            : 'name',
                    label           : 'Name',
                    required        : true,
                    requiredMessage : 'Give the profile a name',
                    maxLength       : 64,
                    placeholder     : 'e.g. Campus Wi-Fi'
                }, {
                    xtype           : 'textfield',
                    name            : 'domain_name',
                    label           : 'Home domain (FQDN)',
                    cls             : 'rd-field rd-mono',
                    required        : true,
                    requiredMessage : 'Enter the home domain',
                    maxLength       : 128,
                    placeholder     : 'e.g. wifi.example.com',
                    validators      : V.domain
                }])]), section('Network matching', 'How a phone knows a hotspot belongs to this provider: at least one RCOI or NAI realm', [{
                    xtype: 'component', cls: 'rd-section-t', html: 'Roaming consortium OIs (RCOIs)'
                }].concat(list('rcoiList', 'Add RCOI', 'onAddRcoi', 'Hex, 3 to 15 bytes (e.g. 5A03BA0000). Android and Apple both use these.'), [{
                    xtype: 'component', cls: 'rd-section-t', html: 'NAI realms'
                }], list('naiList', 'Add NAI realm', 'onAddNai', 'Only Apple devices use NAI realms.'), [{
                    xtype: 'component', reference: 'matchWarn', cls: 'rd-note warn', hidden: true, html: 'Add at least one RCOI or NAI realm, or phones may not pick this network.'
                }]), { margin: '20 0 0 0' }), section('Authentication', 'EAP-TTLS settings the phone uses, and how it checks the RADIUS server', [grid([{
                    xtype       : 'selectfield',
                    name        : 'eap_method',
                    label       : 'EAP method',
                    cls         : 'rd-field full',
                    autoSelect  : true,
                    options     : [
                        { text: 'EAP-TTLS with MSCHAPv2 (recommended)', value: 'ttls_mschap' },
                        { text: 'EAP-TTLS with PAP', value: 'ttls_pap' }
                    ]
                }, {
                    xtype           : 'textfield',
                    name            : 'anonymous_realm',
                    reference       : 'anon',
                    label           : 'Outer identity realm',
                    cls             : 'rd-field rd-mono',
                    required        : true,
                    requiredMessage : 'Enter the realm for the outer identity',
                    maxLength       : 128,
                    placeholder     : 'e.g. example.com',
                    validators      : V.domain
                }, {
                    xtype           : 'textfield',
                    name            : 'domain_suffix_match',
                    reference       : 'suffix',
                    label           : 'Server name match',
                    cls             : 'rd-field rd-mono',
                    maxLength       : 128,
                    placeholder     : 'e.g. radius.example.com',
                    validators      : V.suffixes
                }, {
                    xtype           : 'component',
                    reference       : 'anonHint',
                    cls             : 'rd-hint full'
                }, {
                    xtype           : 'textareafield',
                    name            : 'ca_cert',
                    reference       : 'ca',
                    label           : 'CA certificate (PEM)',
                    cls             : 'rd-field rd-mono full rd-pp-ca',
                    required        : true,
                    requiredMessage : 'Paste the CA certificate',
                    minHeight       : 180,
                    placeholder     : '-----BEGIN CERTIFICATE-----',
                    validators      : V.cert
                }, {
                    xtype           : 'component',
                    reference       : 'caHint',
                    cls             : 'rd-hint full'
                }])], { margin: '20 0 0 0' })]
            }]
            }]
        }, {
            // Outside the scroller, so Save is always in reach
            xtype       : 'container',
            cls         : 'rd-pp-foot',
            layout      : 'auto',
            items: [{
                xtype       : 'container',
                reference   : 'foot',
                cls         : 'rd-pp-footin',
                layout      : { type: 'hbox', align: 'center' },
                items: [
                    { xtype: 'component', reference: 'status', cls: 'rd-hint', flex: 1 },
                    { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
                    { xtype: 'button', reference: 'revertBtn', cls: 'rd-btn', text: 'Undo changes', handler: 'onRevert', disabled: true },
                    { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save profile', handler: 'onSave' }
                ]
            }]
        }];
    }
});
