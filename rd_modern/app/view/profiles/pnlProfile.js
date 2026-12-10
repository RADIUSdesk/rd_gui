/**
 * Right-side drawer to add a profile or edit one (an Ext.Sheet), with Classic's two editors:
 *
 *   Simple (Classic "Simple Edit", pnlAddEditProfile)
 *     Profile      name, system wide (root), add another
 *     Limits       data limit, time limit, speed limit, active sessions
 *     Time slots   up to three Login-Time slots
 *     Advanced     advanced data / time limits (sessions per day / month)
 *   FUP (Classic "FUP Edit", pnlEditProfileFup)
 *     Profile      name, system wide (root)
 *     FUP speed    on / off, speeds, bursting, IP pool, VLAN, active devices
 *     FUP rules    repeatable rules: if usage / time of day → speed up, slow down or block
 *   Components     the profile's components and priorities (read only; change them with the
 *                  list's Components action, Classic's "Advanced Edit"; a name opens the component)
 *
 * New profiles start in the simple editor (Classic adds them with simple_add only).
 *
 *   Rd.view.profiles.pnlProfile.open(id, store)   // id null = new profile
 *   Rd.view.profiles.pnlProfile.hideIfOpen()
 */
Ext.define('Rd.view.profiles.pnlProfile', {
    extend      : 'Ext.Sheet',
    xtype       : 'pnlProfile',

    requires    : [
        'Rd.view.profiles.vcProfile'
    ],

    statics: {
        open: function (id, store) {
            var d = this.instance;
            if (!d || d.destroyed) {
                d = this.instance = Ext.create('Rd.view.profiles.pnlProfile');
                Ext.Viewport.add(d);
            }
            d.getController().edit(id, store, this.openMode || null);
            this.openMode = null;
            return d;
        },
        /** Set before routing to a profile to open it in that editor ('simple' or 'fup'). */
        openMode: null,

        hideIfOpen: function () {
            var d = this.instance;
            if (d && !d.destroyed && !d.getHidden()) {
                d.getController().close(true);
            }
        },

        /** '00:00' … '23:30' (Classic's time fields step 30 minutes), plus any other value loaded. */
        timeOptions: function (extra) {
            var out = [], h, m, t;
            for (h = 0; h < 24; h++) {
                for (m = 0; m < 60; m += 30) {
                    t = Ext.String.leftPad(h, 2, '0') + ':' + Ext.String.leftPad(m, 2, '0');
                    out.push({ text: t, value: t });
                }
            }
            if (extra && !out.some(function (o) { return o.value === extra; })) {
                out.push({ text: extra, value: extra });
                out.sort(function (a, b) { return a.value < b.value ? -1 : 1; });
            }
            return out;
        }
    },

    controller  : 'vcProfile',
    side        : 'right',
    cls         : 'rd-drawer rd-profile',
    modal       : true,
    hideOnMaskTap: false,
    padding     : 0,
    width       : 640,
    layout      : { type: 'vbox', align: 'stretch' },

    constructor: function (config) {
        config = Ext.apply({}, config);
        config.items = this.buildItems();
        this.callParent([config]);
    },

    // ------------------------------------------------------------ Builders

    F: { labelAlign: 'top', cls: 'rd-field', errorTarget: 'under', clearable: false },

    /** A switch row: title, sub text and a toggle (reference ref). */
    switchRow: function (ref, title, sub, value) {
        return {
            xtype   : 'container',
            cls     : 'rd-switch',
            layout  : { type: 'hbox', align: 'center' },
            items   : [
                { xtype: 'component', flex: 1, html: '<div class="t">' + title + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') },
                { xtype: 'togglefield', reference: ref, cls: 'rd-toggle', value: !!value, listeners: { change: 'onToggle' } }
            ]
        };
    },

    /** Segmented choice with a label (reference ref). */
    seg: function (ref, label, items, value, extra) {
        return Ext.apply({
            xtype   : 'container',
            cls     : 'rd-field rd-segfield',
            layout  : { type: 'vbox', align: 'start' },
            items   : [
                { xtype: 'component', cls: 'rd-lbl', html: label },
                {
                    xtype       : 'segmentedbutton',
                    reference   : ref,
                    cls         : 'rd-seg',
                    allowDepress: false,
                    value       : value,
                    items       : items.map(function (i) { return { text: i[1], value: i[0] }; }),
                    listeners   : { change: 'onSegChange' }
                }
            ]
        }, extra);
    },

    /** Amount and unit side by side. */
    amount: function (ref, label, min, max, units, unit, decimals) {
        var me = this;
        return {
            xtype   : 'container',
            cls     : 'rd-form2 rd-amount',
            layout  : 'auto',
            items   : [
                Ext.apply({ xtype: 'numberfield', reference: ref + 'Amount', label: label, minValue: min, maxValue: max,
                    decimals: decimals === undefined ? 2 : decimals, value: 1, required: true }, me.F),
                Ext.apply({ xtype: 'selectfield', reference: ref + 'Unit', label: 'Unit', autoSelect: false,
                    options: units.map(function (u) { return { text: u[1], value: u[0] }; }), value: unit }, me.F)
            ]
        };
    },

    RESETS  : [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['never', 'Never'], ['top_up', 'Top-up']],
    CAPS    : [['hard', 'Hard'], ['soft', 'Soft']],
    DATA_U  : [['mb', 'MB'], ['gb', 'GB']],
    TIME_U  : [['minute', 'Minutes'], ['hour', 'Hours'], ['day', 'Days']],
    SPEED_U : [['kbps', 'Kb/s'], ['mbps', 'Mb/s']],
    DAYS    : [['Mo', 'Mon'], ['Tu', 'Tue'], ['We', 'Wed'], ['Th', 'Thu'], ['Fr', 'Fri'], ['Sa', 'Sat'], ['Su', 'Sun']],

    /** Data or time limit (Classic pnlDataLimit / pnlTimeLimit). k: 'data' or 'time'. */
    capBlock: function (k) {
        var me = this, data = k === 'data';
        return [
            { xtype: 'component', cls: 'rd-section-t', html: data ? 'Data limit' : 'Time limit' },
            me.switchRow(k + 'On', data ? 'Limit data' : 'Limit time', data ? 'Total data a user may use (Rd-Total-Data)' : 'Total time a user may be online (Rd-Total-Time)'),
            {
                xtype       : 'container',
                reference   : k + 'Box',
                cls         : 'rd-subbox',
                layout      : 'auto',
                items       : [
                    me.seg(k + 'Reset', 'Reset', me.RESETS, 'daily'),
                    { xtype: 'component', reference: k + 'TopUp', cls: 'rd-note', hidden: true,
                        html: 'Top-up: the amount is set per user, with top-ups. The profile only sets the counter.' },
                    Ext.apply(data ? me.amount('data', 'Amount', 1, 999, me.DATA_U, 'gb') : me.amount('time', 'Amount', 1, 120, me.TIME_U, 'hour'),
                        { reference: k + 'AmountRow' }),
                    me.seg(k + 'Cap', 'When used up', [['hard', 'Hard: cut off'], ['soft', 'Soft: keep going']], 'hard', { reference: k + 'CapRow' }),
                    Ext.apply(me.switchRow(k + 'Mac', 'Per device', 'Apply the limit per device (for Click-to-Connect)'), { reference: k + 'MacRow' })
                ]
            }
        ];
    },

    /** Advanced data / time limit (Classic pnlAdvDataLimit / pnlAdvTimeLimit). */
    advBlock: function (k) {
        var me = this, data = k === 'advData';
        return [
            { xtype: 'component', cls: 'rd-section-t', html: data ? 'Advanced data limit' : 'Advanced time limit' },
            me.switchRow(k + 'On', data ? 'Limit data per session count' : 'Limit time per session count',
                'Replaces the basic ' + (data ? 'data' : 'time') + ' limit: switching one on switches the other off'),
            {
                xtype       : 'container',
                reference   : k + 'Box',
                cls         : 'rd-subbox',
                layout      : 'auto',
                items       : [
                    data ? me.amount('advData', 'Amount', 1, 999, me.DATA_U, 'gb') : me.amount('advTime', 'Amount', 1, 120, me.TIME_U, 'hour'),
                    {
                        xtype   : 'container',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        items   : [
                            Ext.apply({ xtype: 'spinnerfield', reference: k + 'PerDay', label: 'Sessions per day', minValue: 1, maxValue: 10, stepValue: 1, decimals: 0, value: 1,
                                listeners: { change: 'onPerDay' } }, me.F),
                            Ext.apply({ xtype: 'spinnerfield', reference: k + 'PerMonth', label: 'Sessions per month', minValue: 1, maxValue: 120, stepValue: 1, decimals: 0, value: 1,
                                listeners: { change: 'onPerMonth' } }, me.F)
                        ]
                    },
                    { xtype: 'component', cls: 'rd-hint', html: 'Sessions per month is at least sessions per day.' }
                ]
            }
        ];
    },

    /** One Login-Time slot (Classic pnlLogintime). */
    slotBlock: function (n) {
        var me = this, S = Rd.view.profiles.pnlProfile;
        return {
            xtype   : 'container',
            cls     : 'rd-slot',
            layout  : 'auto',
            items   : [
                me.seg('slot' + n + 'Span', 'Slot ' + n, [['disabled', 'Off'], ['Al', 'Every day'], ['Wk', 'Week days'], ['specific', 'Specific days']], 'disabled'),
                {
                    xtype       : 'container',
                    reference   : 'slot' + n + 'Box',
                    layout      : 'auto',
                    hidden      : true,
                    items       : [{
                        xtype   : 'container',
                        reference: 'slot' + n + 'DaysRow',
                        cls     : 'rd-field rd-segfield',
                        layout  : { type: 'vbox', align: 'start' },
                        items   : [
                            { xtype: 'component', cls: 'rd-lbl', html: 'Days' },
                            {
                                xtype       : 'segmentedbutton',
                                reference   : 'slot' + n + 'Days',
                                cls         : 'rd-seg rd-days',
                                allowMultiple: true,
                                items       : me.DAYS.map(function (d) { return { text: d[1], value: d[0] }; }),
                                listeners   : { change: 'onSegChange' }
                            }
                        ]
                    }, {
                        xtype   : 'container',
                        cls     : 'rd-form2',
                        layout  : 'auto',
                        items   : [
                            Ext.apply({ xtype: 'selectfield', reference: 'slot' + n + 'Start', label: 'From', autoSelect: false, options: S.timeOptions(), value: '08:00' }, me.F),
                            Ext.apply({ xtype: 'selectfield', reference: 'slot' + n + 'End', label: 'To', autoSelect: false, options: S.timeOptions(), value: '17:00' }, me.F)
                        ]
                    }]
                }
            ]
        };
    },

    buildItems: function () {
        var me = this, F = me.F;
        return [{
            xtype       : 'component',
            reference   : 'head',
            cls         : 'rd-d-head'
        }, {
            // Which editor (edit only): Classic's Simple Edit / FUP Edit
            xtype       : 'container',
            reference   : 'modeBar',
            cls         : 'rd-modebar',
            layout      : { type: 'hbox', align: 'center', wrap: true },
            items       : [{
                xtype       : 'segmentedbutton',
                reference   : 'mode',
                cls         : 'rd-seg',
                allowDepress: false,
                value       : 'simple',
                items       : [
                    { text: 'Simple editor', value: 'simple' },
                    { text: 'FUP editor', value: 'fup' }
                ],
                listeners   : { change: 'onModeChange' }
            }, {
                xtype       : 'component',
                reference   : 'modeHint',
                cls         : 'rd-hint',
                flex        : 1,
                minWidth    : 200
            }]
        }, {
            xtype       : 'formpanel',
            reference   : 'form',
            cls         : 'rd-d-form',
            flex        : 1,
            layout      : 'fit',
            padding     : 0,
            scrollable  : false,
            items: [{
                xtype       : 'tabpanel',
                reference   : 'tabs',
                layout      : { type: 'card', animation: false },
                cls         : 'rd-tabs',
                tabBar      : { cls: 'rd-tabbar', layout: { pack: 'start' }, scrollable: 'x' },
                defaults    : { scrollable: 'y', cls: 'rd-d-body', layout: 'auto' },
                items: [{
                    title   : 'Profile',
                    itemId  : 'general',
                    items: [{
                        xtype: 'component', cls: 'rd-section-t', html: 'Profile'
                    }, Ext.apply({
                        xtype       : 'textfield',
                        reference   : 'name',
                        name        : 'name',
                        label       : 'Name',
                        required    : true,
                        autoComplete: false
                    }, F), {
                        xtype       : 'component',
                        reference   : 'renameHint',
                        cls         : 'rd-hint',
                        hidden      : true,
                        html        : 'Renaming also renames the profile on the users, vouchers and devices that use it.'
                    }, Ext.apply(me.switchRow('forSystem', 'System wide', 'Every cloud can use this profile'), { reference: 'forSystemRow' }), {
                        xtype       : 'component',
                        reference   : 'sysWarn',
                        cls         : 'rd-note warn',
                        hidden      : true
                    }, Ext.apply(me.switchRow('addMore', 'Add another', 'Keep the drawer open after saving, to add the next profile'), { reference: 'addMoreRow' })]
                }, {
                    title   : 'Limits',
                    itemId  : 'limits',
                    reference: 'limitsTab',
                    items   : [].concat(me.capBlock('data'), me.capBlock('time'), [
                        { xtype: 'component', cls: 'rd-section-t', html: 'Speed limit' },
                        me.switchRow('speedOn', 'Limit speed', 'WISPr bandwidth up and down'),
                        {
                            xtype       : 'container',
                            reference   : 'speedBox',
                            cls         : 'rd-subbox',
                            layout      : 'auto',
                            items       : [
                                me.amount('speedUp', 'Upload', 1, 1023, me.SPEED_U, 'mbps'),
                                me.amount('speedDown', 'Download', 1, 1023, me.SPEED_U, 'mbps')
                            ]
                        },
                        { xtype: 'component', cls: 'rd-section-t', html: 'Sessions' },
                        me.switchRow('sessionOn', 'Limit sessions', 'How many sessions a user may have at the same time (Simultaneous-Use)'),
                        {
                            xtype       : 'container',
                            reference   : 'sessionBox',
                            cls         : 'rd-subbox rd-form2',
                            layout      : 'auto',
                            items       : [
                                Ext.apply({ xtype: 'spinnerfield', reference: 'sessionLimit', label: 'Sessions at once', minValue: 1, maxValue: 120, stepValue: 1, decimals: 0, value: 1 }, F)
                            ]
                        }
                    ])
                }, {
                    title   : 'Time slots',
                    itemId  : 'slots',
                    reference: 'slotsTab',
                    items   : [
                        { xtype: 'component', cls: 'rd-section-t', html: 'When users may connect' },
                        { xtype: 'component', cls: 'rd-hint', html: 'Up to three slots (Login-Time). With every slot off, users may connect at any time.' },
                        me.slotBlock(1), me.slotBlock(2), me.slotBlock(3)
                    ]
                }, {
                    title   : 'Advanced',
                    itemId  : 'advanced',
                    reference: 'advancedTab',
                    items   : [].concat(me.advBlock('advData'), me.advBlock('advTime'))
                }, {
                    title   : 'FUP speed',
                    itemId  : 'fupspeed',
                    reference: 'fupSpeedTab',
                    items   : [
                        { xtype: 'component', cls: 'rd-section-t', html: 'Fair usage policy' },
                        me.switchRow('fupOn', 'FUP on', 'Off removes this profile\'s FUP settings and rules when you save'),
                        {
                            xtype       : 'container',
                            reference   : 'fupBox',
                            layout      : 'auto',
                            items       : [
                                { xtype: 'component', cls: 'rd-section-t', html: 'Basic speed' },
                                me.amount('fupUp', 'Upload', 1, 1023, me.SPEED_U, 'mbps'),
                                me.amount('fupDown', 'Download', 1, 1023, me.SPEED_U, 'mbps'),
                                { xtype: 'component', cls: 'rd-section-t', html: 'Bursting' },
                                me.switchRow('burstOn', 'Bursting', 'Let traffic burst above the basic speed for a while'),
                                {
                                    xtype       : 'container',
                                    reference   : 'burstBox',
                                    cls         : 'rd-subbox rd-form3',
                                    layout      : 'auto',
                                    items       : [
                                        Ext.apply({ xtype: 'numberfield', reference: 'burstLimit', label: 'Burst limit (%)', minValue: 1, maxValue: 200, decimals: 0, value: 100, required: true }, F),
                                        Ext.apply({ xtype: 'numberfield', reference: 'burstTime', label: 'Burst time (s)', minValue: 1, maxValue: 600, decimals: 0, value: 100, required: true }, F),
                                        Ext.apply({ xtype: 'numberfield', reference: 'burstThreshold', label: 'Threshold (%)', minValue: 1, maxValue: 200, decimals: 0, value: 100, required: true }, F)
                                    ]
                                },
                                { xtype: 'component', cls: 'rd-section-t', html: 'Optional' },
                                {
                                    xtype   : 'container',
                                    cls     : 'rd-form2',
                                    layout  : 'auto',
                                    items   : [
                                        Ext.apply({ xtype: 'textfield', reference: 'fupIpPool', label: 'IP pool', placeholder: 'Optional', autoComplete: false }, F),
                                        Ext.apply({ xtype: 'numberfield', reference: 'fupVlan', label: 'VLAN', placeholder: 'Optional', minValue: 1, maxValue: 4094, decimals: 0 }, F),
                                        Ext.apply({ xtype: 'selectfield', reference: 'fupSessions', label: 'Active devices limit', autoSelect: false,
                                            displayField: 'name', valueField: 'id', store: { fields: ['id', 'name'], data: [{ id: 0, name: 'No Limit' }] }, value: 0 }, F)
                                    ]
                                }
                            ]
                        }
                    ]
                }, {
                    title   : 'FUP rules',
                    itemId  : 'rules',
                    reference: 'rulesTab',
                    items   : [
                        { xtype: 'component', cls: 'rd-section-t', html: 'Rules' },
                        { xtype: 'component', reference: 'rulesHint', cls: 'rd-hint', html: 'Each rule changes the speed (or blocks) once a user passes a usage amount, or during a time of day.' },
                        { xtype: 'container', reference: 'rules', cls: 'rd-rules', layout: 'auto' },
                        { xtype: 'button', reference: 'addRuleBtn', cls: 'rd-btn', iconCls: 'x-fa fa-plus', text: 'Add rule', handler: 'onAddRule' }
                    ]
                }, {
                    title   : 'Components',
                    itemId  : 'components',
                    reference: 'componentsTab',
                    items   : [
                        { xtype: 'component', cls: 'rd-section-t', html: 'Profile components' },
                        { xtype: 'component', reference: 'componentsInfo', listeners: { element: 'element', click: 'onComponentsInfoClick' } },
                        { xtype: 'component', cls: 'rd-hint', html: 'Each component has a priority from 1 to 5 (higher takes priority, as the Classic GUI puts it). ' +
                            'To add or remove one, select the profile in the list and use <b>Components</b>. ' +
                            'Tap a component to see or change its RADIUS attributes.' }
                    ]
                }]
            }]
        }, {
            xtype       : 'container',
            reference   : 'discard',
            cls         : 'rd-discard',
            hidden      : true,
            layout      : { type: 'hbox', align: 'center', wrap: true },
            items: [
                { xtype: 'component', flex: 1, minWidth: 160, html: 'Discard your unsaved changes?' },
                { xtype: 'button', cls: 'rd-btn', text: 'Keep editing', handler: 'onKeepEditing' },
                { xtype: 'button', cls: 'rd-btn danger', text: 'Discard', handler: 'onDiscard' }
            ]
        }, {
            xtype   : 'container',
            cls     : 'rd-d-foot',
            layout  : { type: 'hbox', align: 'center' },
            items: [
                { xtype: 'button', reference: 'delBtn', cls: 'rd-btn ghost danger', text: 'Delete', handler: 'onDelete' },
                { xtype: 'component', reference: 'dirtyFlag', cls: 'rd-dirty', html: '● Unsaved changes', hidden: true },
                { xtype: 'component', flex: 1 },
                { xtype: 'button', cls: 'rd-btn', text: 'Cancel', handler: 'onCancel' },
                { xtype: 'button', reference: 'saveBtn', cls: 'rd-btn primary', text: 'Save changes', handler: 'onSave' }
            ]
        }];
    }
});
