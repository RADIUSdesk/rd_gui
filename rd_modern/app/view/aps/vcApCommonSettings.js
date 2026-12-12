/** Configure › Common settings of an AP profile (Rd.view.aps.pnlApCommonSettings). */
Ext.define('Rd.view.aps.vcApCommonSettings', {
    extend  : 'Rd.view.meshes.vcMeshNodeSettings',
    alias   : 'controller.vcApCommonSettings',

    requires: ['Rd.view.meshes.vcMeshNodeSettings'],

    SAVED_TEXT: 'Saved the common settings',

    api: function () {
        return Rd.getApplication().getController('cApProfiles');
    },

    recordId: function () {
        return this.getView().getApProfileId();
    },

    load: function (profileId) {
        var me = this;
        return Ext.Promise.all([me.api().commonSettings(profileId), me.api().commonSettingLists()]).then(function (r) {
            me.setLists(r[1]);
            return r[0];
        });
    },

    setLists: function (l) {
        var me = this;
        me.lists = l;
        me.field('country').setOptions(l.countries.map(function (c) { return { text: c.name, value: c.id }; }));
        me.field('timezone').setOptions(l.timezones.map(function (z) { return { text: z.name, value: z.id }; }));
        me.field('schedule_id').setOptions(l.schedules.map(function (s) { return { text: s.name, value: s.id }; }));
    },

    afterFill: function (d) {
        var me = this;
        me.lookup('report_adv_proto').setValue(d.report_adv_proto === 'https' ? 'https' : 'http');
        me.lookup('vlan_range_or_list').setValue(d.vlan_range_or_list === 'list' ? 'list' : 'range');
        if (d.schedule_id === null || d.schedule_id === undefined) { me.field('schedule_id').setValue(null); }
    },

    /** The mesh's sync without the LAN bridge, and with "access point" in the reporting hint. */
    sync: function () {
        var me = this, on = function (n) { return me.lookup(n) ? me.lookup(n).getValue() : me.field(n).getValue(); },
            list = me.lookup('vlan_range_or_list').getValue() === 'list', vlan = on('vlan_enable'),
            dur = Rd.view.meshes.vcMeshNodeSettings.dur, light = me.field('report_adv_light').getValue(), dead = me.field('heartbeat_dead_after').getValue(),
            s = me.field('vlan_start').getValue(), e = me.field('vlan_end').getValue();
        me.box('scheduleBox', on('enable_schedules'));
        me.box('rebootBox', on('gw_auto_reboot'));
        me.box('vlanBox', vlan);
        me.show(me.lookup('vlanStart'), vlan && !list);
        me.show(me.lookup('vlanEnd'), vlan && !list);
        me.show(me.lookup('vlanList'), vlan && list);
        me.lookup('reportHint').setHtml(light && dead ?
            'An access point reports every ' + dur(light) + ' and shows as offline after ' + dur(dead) + ' without contact' +
            (dead < light * 2 ? ': that is less than two reports, so it may flap between online and offline.' : '.') : '');
        me.lookup('vlanHint').setHtml(!vlan ? '' : list ? '' : s && e && e > s ? 'VLAN ' + s + ' to ' + e + ': ' + (e - s + 1) + ' VLANs.' : '');
    },

    save: function (profileId, v) {
        return this.api().editCommonSettings(profileId, v);
    }
});
