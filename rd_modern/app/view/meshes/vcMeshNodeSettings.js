/** Configure › Node settings (Rd.view.meshes.pnlMeshNodeSettings). */
Ext.define('Rd.view.meshes.vcMeshNodeSettings', {
    extend  : 'Rd.view.meshes.vcMeshForm',
    alias   : 'controller.vcMeshNodeSettings',

    SAVED_TEXT: 'Saved the node settings',

    load: function (meshId) {
        var me = this;
        return Ext.Promise.all([me.api().nodeSettings(meshId), me.api().nodeSettingLists(meshId)]).then(function (r) {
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
        me.field('eth_br_with').setOptions(l.bridges.map(function (b) {
            var t = Rd.view.meshes.pnlMeshExits.type(b.type)[1], ssids = (b.entries || []).map(function (e) { return e.name; });
            return { text: t + (ssids.length ? ' (for ' + ssids.join(', ') + ')' : ''), value: b.id };
        }));
    },

    afterFill: function (d) {
        var me = this;
        me.lookup('report_adv_proto').setValue(d.report_adv_proto === 'https' ? 'https' : 'http');
        me.lookup('vlan_range_or_list').setValue(d.vlan_range_or_list === 'list' ? 'list' : 'range');
        // Keep what is stored even when the list no longer has it (a channel, or an exit point that is gone)
        if (d.five_chan !== undefined && d.five_chan !== null) {
            me.field('five_chan').setValue(d.five_chan === 'auto' ? 'auto' : parseInt(d.five_chan, 10));
        }
        if (d.eth_br_with && !me.lists.bridges.some(function (b) { return b.id === d.eth_br_with; })) {
            me.field('eth_br_with').setValue(null);
        }
        if (d.schedule_id === null) { me.field('schedule_id').setValue(null); }
    },

    sync: function () {
        var me = this, on = function (n) { return me.lookup(n) ? me.lookup(n).getValue() : me.field(n).getValue(); },
            list = me.lookup('vlan_range_or_list').getValue() === 'list', vlan = on('vlan_enable'),
            dur = Rd.view.meshes.vcMeshNodeSettings.dur, light = me.field('report_adv_light').getValue(), dead = me.field('heartbeat_dead_after').getValue(),
            s = me.field('vlan_start').getValue(), e = me.field('vlan_end').getValue();
        me.box('scheduleBox', on('enable_schedules'));
        me.box('ethBrBox', on('eth_br_chk'));
        me.box('rebootBox', on('gw_auto_reboot'));
        me.box('vlanBox', vlan);
        me.show(me.lookup('vlanStart'), vlan && !list);
        me.show(me.lookup('vlanEnd'), vlan && !list);
        me.show(me.lookup('vlanList'), vlan && list);
        me.lookup('ethBrHint').setHtml(me.lists && !me.lists.bridges.length ? 'There is no bridge or NAT exit point to bridge with yet.' : '');
        me.lookup('reportHint').setHtml(light && dead ?
            'A node reports every ' + dur(light) + ' and shows as offline after ' + dur(dead) + ' without contact' +
            (dead < light * 2 ? ': that is less than two reports, so a node may flap between online and offline.' : '.') : '');
        me.lookup('vlanHint').setHtml(!vlan ? '' : list ? '' : s && e && e > s ? 'VLAN ' + s + ' to ' + e + ': ' + (e - s + 1) + ' VLANs.' : '');
    },

    box: function (ref, on) {
        var c = this.lookup(ref), me = this;
        c.setHidden(!on);
        c.query('field').forEach(function (f) { if (!f.getHidden()) { me.enable(f, on); } });
    },

    show: function (f, on) {
        f.setHidden(!on);
        this.enable(f, on);
    },

    enable: function (f, on) {
        if (f.getDisabled() === !on) { return; }
        f.setDisabled(!on);
        if (on && f.setError) { f.setError(null); }
    },

    markDirty: function () {
        this.callParent();
        if (!this.filling) { this.sync(); }
    },

    validate: function () {
        var me = this, s = me.field('vlan_start'), e = me.field('vlan_end');
        if (!me.callParent()) { return false; }
        if (!s.getDisabled() && !e.getDisabled() && e.getValue() <= s.getValue()) {
            e.setError('Higher than the first VLAN');
            e.focus();
            return false;
        }
        return true;
    },

    values: function () {
        var v = this.callParent();
        v.report_adv_proto = this.lookup('report_adv_proto').getValue();
        if (v.vlan_enable) {
            v.vlan_range_or_list = this.lookup('vlan_range_or_list').getValue();
            if (v.vlan_list) { v.vlan_list = v.vlan_list.split(',').map(function (x) { return x.trim(); }).join(','); }
        }
        return v;
    },

    save: function (meshId, v) {
        return this.api().editNodeSettings(meshId, v);
    },

    statics: {
        /** 90 → "1.5 min", 600 → "10 min", 7200 → "2 h". */
        dur: function (s) {
            if (s < 60) { return s + ' s'; }
            if (s < 3600) { return +(s / 60).toFixed(1) + ' min'; }
            return +(s / 3600).toFixed(1) + ' h';
        }
    }
});
