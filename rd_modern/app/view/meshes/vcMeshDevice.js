/** Device drawer (Rd.view.meshes.pnlMeshDevice). */
Ext.define('Rd.view.meshes.vcMeshDevice', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshDevice',

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.close();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        Ext.on('rdtheme', me.onTheme, me);
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        Ext.un('rdtheme', this.onTheme, this);
        this.callParent();
    },

    onTheme: function () {
        Rd.view.meshes.MeshMonitor.colorChart(this.lookup('chart'));
    },

    api: function () {
        return (this.o && this.o.api) || Rd.getApplication().getController('cMeshes');
    },

    /** Words for where the device is: a mesh (default) or an AP (o.words). */
    WORDS: {
        whole   : 'on the whole mesh',
        here    : 'this mesh',
        only    : 'Applies on the nodes of this mesh only.',
        nodes   : 'The nodes get it with their next check-in.',
        scope   : 'This mesh'
    },

    w: function (k) {
        return ((this.o && this.o.words) || {})[k] || this.WORDS[k];
    },

    /** o: { meshId, by, span, device (a row of the list), changed, api, words } */
    start: function (o) {
        var me = this, token = {};
        me.o = o;
        me.d = Ext.apply({}, o.device);
        me.token = token;
        me.lookup('note').setHtml('');
        me.lookup('actSeg').setValue('alias');
        me.lookup('scope').getItems().getAt(0).setText(me.w('scope'));
        me.lookup('scope').setValue(me.d.cloud_flag ? 'cloud_wide' : 'network_only');
        me.onActChange();
        me.fillActions();
        me.render(null);
        me.getView().show();
        me.lookup('chartHead').setHtml('<b>Data over ' + Rd.view.meshes.MeshMonitor.spanText(o.span) + '</b> <span class="rd-muted">Loading…</span>');
        me.api().usage(o.meshId, { by: o.by, span: o.span, mac: me.d.mac }).then(function (r) {
            if (me.destroyed || me.token !== token) { return; }
            me.report = r;
            Rd.view.meshes.MeshMonitor.fillChart(me.lookup('chart'), me.lookup('chartEmpty'), (r.graph || {}).items);
            me.render(r.device_info || null);
        }, function (err) {
            if (me.destroyed || me.token !== token) { return; }
            me.lookup('chartHead').setHtml('<b>Data</b> <span class="rd-err">' + Rd.util.Ui.esc(Rd.util.Ui.errorText(err, 'Could not load the data of this device')) + '</span>');
        });
        if (!me.fwLoaded) {
            me.api().firewallProfiles().then(function (items) {
                if (me.destroyed) { return; }
                me.fwLoaded = true;
                me.lookup('fwProfile').setOptions(items.map(function (i) { return { text: i.name, value: i.id }; }));
                me.lookup('fwProfile').setPlaceholder(items.length ? 'Pick a profile' : 'This cloud has no firewall profiles yet');
                me.fillActions();
            });
        }
    },

    vendor: function (info) {
        var v = (info && info.vendor) || this.d.vendor || '';
        v = String(v).trim();
        return v === 'Unknown' ? '' : v;
    },

    render: function (info) {
        var me = this, U = Rd.util.Ui, M = Rd.view.meshes.MeshMonitor, d = me.d, o = me.o, rep = me.report || {}, t = rep.totals || {}, facts = [],
            band = info && info.frequency_band ? { two: '2.4 GHz', five: '5 GHz', five_lower: '5 GHz (lower)', five_upper: '5 GHz (upper)' }[info.frequency_band] || info.frequency_band : null,
            retry = M.retryText(d.l_tx_failed, d.l_tx_retries), vendor = me.vendor(info);
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-mobile-alt"></i></div><div class="who"><h3>' + U.esc(d.alias || d.mac) + '</h3>' +
            '<div class="s">' + (d.alias ? '<span class="mono">' + U.esc(d.mac) + '</span>' + (vendor ? ' · ' : '') : '') + U.esc(vendor || (d.alias ? '' : 'Unknown vendor')) + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.close(); });
        facts.push(['Signal now', M.signalHtml(d.l_signal || d.signal, null, true)]);
        facts.push(['Average signal', M.signalHtml(d.signal_avg, null, true)]);
        facts.push(['State', d.state === 'up' ? '<span class="rd-pill ok"><span class="rd-dot"></span>Connected</span>' : 'Last seen ' + U.esc(d.l_modified_human || '')]);
        facts.push([o.by === 'node' ? 'Node' : 'SSID', U.esc(d.name)]);
        if (o.by === 'node' || d.l_node) {
            facts.push([o.by === 'node' ? 'Latest SSID' : 'Latest node', U.esc(o.by === 'node' ? d.l_entry : d.l_node) + (band ? ' <span class="rd-muted">· ' + band + '</span>' : '')]);
        } else if (band) {
            facts.push(['Band', band]);
        }
        // The list's latest row can come from the hourly summary (no rates); the report has the last sample
        if (d.l_tx_bitrate || d.l_rx_bitrate || (info && (info.tx_bitrate || info.rx_bitrate))) {
            facts.push(['Bit rate', '↓ ' + M.rate(d.l_tx_bitrate || (info && info.tx_bitrate)) + ' &nbsp; ↑ ' + M.rate(d.l_rx_bitrate || (info && info.rx_bitrate))]);
        }
        facts.push(['Data', '↓ ' + U.bytes(d.tx_bytes) + ' &nbsp; ↑ ' + U.bytes(d.rx_bytes) + ' <span class="rd-muted">in ' + M.spanText(o.span) + (o.by === 'node' ? ', this node' : ', this SSID') + '</span>']);
        if (retry) { facts.push(['Last report', U.esc(retry)]); }
        me.lookup('facts').setHtml('<div class="rd-meshdev-facts">' + facts.map(function (f) {
            return '<div class="f"><div class="k">' + f[0] + '</div><div class="v">' + f[1] + '</div></div>';
        }).join('') + '</div>' + (me.flagTags() ? '<div class="rd-meshdev-flags">' + me.flagTags() + '</div>' : ''));
        if (me.report) {
            me.lookup('chartHead').setHtml('<b>Its data over ' + M.spanText(o.span) + '</b> <span class="rd-muted">' + U.bytes(t.data_in) + ' in · ' + U.bytes(t.data_out) + ' out, ' + me.w('whole') + '</span>');
        }
    },

    flagTags: function () {
        var d = this.d, U = Rd.util.Ui, t = [], where = d.cloud_flag ? ' (whole cloud)' : ' (' + this.w('here') + ')';
        if (d.block_flag) { t.push('<span class="rd-tag bad"><i class="x-fa fa-ban"></i> Blocked' + where + '</span>'); }
        if (d.limit_flag) { t.push('<span class="rd-tag warn"><i class="x-fa fa-tachometer-alt"></i> Limited ↑ ' + U.esc(d.bw_up) + ' ↓ ' + U.esc(d.bw_down) + where + '</span>'); }
        if (d.firewall_flag) { t.push('<span class="rd-tag"><i class="x-fa fa-fire"></i> Firewall ' + U.esc(d.fw_profile) + where + '</span>'); }
        return t.join('');
    },

    // ------------------------------------------------------------ Actions

    onActChange: function () {
        var me = this, a = me.lookup('actSeg').getValue() || 'alias';
        me.lookup('acts').items.each(function (c) { c.setHidden(c.getItemId() !== a); });
        me.lookup('scopeBox').setHidden(a === 'alias');
        me.onScopeChange();
    },

    onScopeChange: function () {
        var cloud = this.lookup('scope').getValue() === 'cloud_wide';
        this.lookup('scopeHint').setHtml((cloud ?
            '<i class="x-fa fa-exclamation-triangle"></i> Applies on every mesh and AP profile of this cloud: their nodes and access points all get the change.' :
            this.w('only')) +
            '<br>A device has one of block, speed limit or firewall: applying one replaces the other.');
        this.lookup('scopeHint').toggleCls('warn', cloud);
    },

    /** The forms show what the device has now: a Remove button only where there is something to remove. */
    fillActions: function () {
        var me = this, d = me.d, amt = function (s) {
            var m = /^([\d.]+)\s*(kbps|mbps)/i.exec(String(s || ''));
            return m ? [Math.max(1, Math.round(parseFloat(m[1]))), m[2].toLowerCase()] : [1, 'mbps'];
        }, up = amt(d.bw_up), down = amt(d.bw_down), fw;
        me.lookup('alias').setValue(d.alias || '');
        me.lookup('alias').setError(null);
        me.lookup('aliasRemove').setHidden(!d.alias);
        me.lookup('aliasApply').setText(d.alias ? 'Save alias' : 'Add alias');
        me.lookup('limit_upload_amount').setValue(up[0]);
        me.lookup('limit_upload_unit').setValue(up[1]);
        me.lookup('limit_download_amount').setValue(down[0]);
        me.lookup('limit_download_unit').setValue(down[1]);
        me.lookup('limitRemove').setHidden(!d.limit_flag);
        me.lookup('limitApply').setText(d.limit_flag ? 'Change limit' : 'Apply limit');
        me.lookup('blockText').setHtml(d.block_flag ?
            '<p><b>This device is blocked</b>' + (d.cloud_flag ? ' on the whole cloud' : ' on ' + me.w('here')) + '. Unblock it to let it connect again.</p>' :
            '<p>A blocked device cannot connect to the SSIDs of ' + (me.lookup('scope').getValue() === 'cloud_wide' ? 'this cloud' : me.w('here')) + '.</p>');
        me.lookup('blockRemove').setHidden(!d.block_flag);
        me.lookup('blockApply').setHidden(!!d.block_flag);
        fw = Ext.Array.findBy(me.lookup('fwProfile').getOptions ? (me.lookup('fwProfile').getStore().getRange()) : [], function (r) { return r.get('text') === d.fw_profile; });
        me.lookup('fwProfile').setValue(fw ? fw.get('value') : null);
        me.lookup('fwRemove').setHidden(!d.firewall_flag);
        me.lookup('fwApply').setText(d.firewall_flag ? 'Change profile' : 'Apply profile');
    },

    scope: function () {
        return this.lookup('scope').getValue() || 'network_only';
    },

    /** Send one action; on success update the drawer from what was sent and reload the list. */
    send: function (what, data, btn, done, okText) {
        var me = this, U = Rd.util.Ui, o = me.o;
        btn.disable();
        me.api().macAction(o.meshId, what, me.d.mac, data).then(function () {
            if (me.destroyed) { return; }
            btn.enable();
            if (what !== 'alias') {
                // The backend keeps one of block / limit / firewall per device and mesh (or cloud): it
                // removes the others before it saves, and a remove takes them all away
                me.d.block_flag = me.d.limit_flag = me.d.firewall_flag = false;
            }
            done(me.d);
            me.fillActions();
            me.render(me.report ? me.report.device_info || null : null);
            me.lookup('note').setHtml('<i class="x-fa fa-check"></i> ' + U.esc(okText) + (what === 'alias' ? '' : ' ' + me.w('nodes')));
            if (o.changed) { o.changed(); }
        }, function (err) {
            if (me.destroyed) { return; }
            btn.enable();
            U.toast(U.errorText(err, 'Could not do that'));
        });
    },

    /** A cloud wide change touches other meshes: ask first. */
    confirmScope: function (text, fn) {
        if (this.scope() !== 'cloud_wide') { fn(); return; }
        Rd.util.Ui.confirm('Whole cloud', text + ' on every mesh and AP profile of this cloud?', function (b) {
            if (b === 'yes') { fn(); }
        });
    },

    onAlias: function () {
        var me = this, f = me.lookup('alias'), v = String(f.getValue() || '').trim();
        if (!f.validate()) { return; }
        me.send('alias', { alias: v }, me.lookup('aliasApply'), function (d) { d.alias = v; }, 'Alias saved.');
    },

    onAliasRemove: function () {
        var me = this;
        me.send('alias', { remove_alias: 'remove_alias', alias: '' }, me.lookup('aliasRemove'), function (d) { d.alias = false; }, 'Alias removed.');
    },

    onLimit: function () {
        var me = this, L = function (r) { return me.lookup(r); }, data, scope = me.scope();
        if (!L('limit_upload_amount').validate() || !L('limit_download_amount').validate()) { return; }
        data = {
            scope                   : scope,
            limit_upload_amount     : L('limit_upload_amount').getValue(),
            limit_upload_unit       : L('limit_upload_unit').getValue(),
            limit_download_amount   : L('limit_download_amount').getValue(),
            limit_download_unit     : L('limit_download_unit').getValue()
        };
        me.confirmScope('Limit this device', function () {
            me.send('limit', data, L('limitApply'), function (d) {
                d.limit_flag = true;
                d.cloud_flag = scope === 'cloud_wide';
                d.bw_up = data.limit_upload_amount + ' ' + data.limit_upload_unit;
                d.bw_down = data.limit_download_amount + ' ' + data.limit_download_unit;
            }, 'Speed limit applied.');
        });
    },

    onLimitRemove: function () {
        var me = this;
        me.send('limit', { scope: me.d.cloud_flag ? 'cloud_wide' : 'network_only', remove_limit: 'remove_limit' }, me.lookup('limitRemove'), function (d) { d.limit_flag = false; }, 'Speed limit removed.');
    },

    onBlock: function () {
        var me = this, scope = me.scope();
        Rd.util.Ui.confirm('Block device', 'Block <b>' + Rd.util.Ui.esc(me.d.alias || me.d.mac) + '</b> on ' + (scope === 'cloud_wide' ? 'every mesh and AP profile of this cloud' : me.w('here')) + '?', function (b) {
            if (b !== 'yes') { return; }
            me.send('block', { scope: scope }, me.lookup('blockApply'), function (d) {
                d.block_flag = true;
                d.cloud_flag = scope === 'cloud_wide';
            }, 'Device blocked.');
        });
    },

    onBlockRemove: function () {
        var me = this;
        me.send('block', { scope: me.d.cloud_flag ? 'cloud_wide' : 'network_only', remove_block: 'remove_block' }, me.lookup('blockRemove'), function (d) { d.block_flag = false; }, 'Device unblocked.');
    },

    onFirewall: function () {
        var me = this, f = me.lookup('fwProfile'), id = f.getValue(), rec = f.getSelection(), scope = me.scope();
        if (!id) {
            f.setError('Pick a firewall profile');
            return;
        }
        f.setError(null);
        me.confirmScope('Apply this firewall profile', function () {
            me.send('firewall', { scope: scope, firewall_profile_id: id }, me.lookup('fwApply'), function (d) {
                d.firewall_flag = true;
                d.cloud_flag = scope === 'cloud_wide';
                d.fw_profile = rec ? rec.get('text') : '';
            }, 'Firewall profile applied.');
        });
    },

    onFirewallRemove: function () {
        var me = this;
        me.send('firewall', { scope: me.d.cloud_flag ? 'cloud_wide' : 'network_only', remove_firewall: 'remove_firewall' }, me.lookup('fwRemove'), function (d) { d.firewall_flag = false; }, 'Firewall profile removed.');
    },

    close: function () {
        this.token = null;
        this.getView().hide();
    }
});
