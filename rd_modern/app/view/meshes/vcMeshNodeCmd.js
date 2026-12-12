/** Node command drawer (Rd.view.meshes.pnlMeshNodeCmd). */
Ext.define('Rd.view.meshes.vcMeshNodeCmd', {
    extend  : 'Ext.app.ViewController',
    alias   : 'controller.vcMeshNodeCmd',

    init: function () {
        var me = this;
        me.keyHandler = function (e) {
            if (e.key === 'Escape' && !me.getView().getHidden() && !(Ext.Msg && Ext.Msg.isVisible && Ext.Msg.isVisible())) {
                me.close();
            }
        };
        document.addEventListener('keydown', me.keyHandler);
        me.lookup('history').on('painted', function (c) {
            c.el.on('click', function (e) {
                var row = e.getTarget('.rd-meshcmd-row.has-reply');
                if (row) { Ext.fly(row).toggleCls('open'); }
            });
        }, me, { single: true });
    },

    destroy: function () {
        document.removeEventListener('keydown', this.keyHandler);
        this.callParent();
    },

    api: function () {
        return (this.o && this.o.api) || Rd.getApplication().getController('cMeshes');
    },

    /** Words for what runs the command: a node (default) or an access point (o.words). */
    WORDS: { one: 'node', many: 'nodes' },

    w: function (k) {
        return ((this.o && this.o.words) || {})[k] || this.WORDS[k];
    },

    renderHead: function (o) {
        var me = this, U = Rd.util.Ui, one = o.nodes.length === 1;
        me.lookup('head').setHtml('<div class="row"><div class="rd-avatar lg"><i class="x-fa fa-terminal"></i></div><div class="who"><h3>' +
            (one ? U.esc(o.nodes[0].name) : o.nodes.length + ' ' + me.w('many')) + '</h3><div class="s">' + (one ? 'Commands of this ' + me.w('one') : U.esc(o.nodes.map(function (n) { return n.name; }).join(', '))) + '</div></div>' +
            '<button class="rd-iconbtn-raw" data-act="close" aria-label="Close">' + U.icon('x') + '</button></div>');
        me.lookup('head').el.down('[data-act=close]').on('click', function () { me.close(); });
    },

    /** o: { nodes: [{ id, name }], history, sent, api, words } */
    start: function (o) {
        var me = this, one = o.nodes.length === 1;
        me.o = o;
        me.renderHead(o);
        me.lookup('command').setValue('');
        me.lookup('command').setError(null);
        me.lookup('predefined').setError(null);
        me.lookup('histBox').setHidden(!one);
        me.onKindChange();
        me.getView().show();
        if (!me.commands) {
            me.commands = me.api().predefinedCommands().then(function (items) {
                if (me.destroyed) { return items; }
                me.lookup('predefined').setOptions(items.map(function (i) { return { text: i.name, value: i.id }; }));
                me.lookup('predefined').setPlaceholder(items.length ? 'Pick a command' : 'This cloud has no predefined commands');
                return items;
            });
        }
        if (one) {
            me.history = [];
            me.loadHistory();
        }
        if (!o.history) {
            Ext.defer(function () {
                var f = me.lookup(me.kind() === 'predefined_command' ? 'predefined' : 'command');
                if (f && !f.destroyed) { f.focus(); }
            }, 300);
        }
    },

    kind: function () {
        return this.lookup('kind').getValue() || 'predefined_command';
    },

    onKindChange: function () {
        var k = this.kind();
        this.lookup('predefined').setHidden(k !== 'predefined_command');
        this.lookup('command').setHidden(k === 'predefined_command');
        this.lookup('kindHint').setHtml({
            predefined_command  : 'A command saved for this cloud (Other › Predefined commands in the Classic GUI).',
            execute             : 'Runs on the ' + this.w('one') + '; nothing comes back.',
            execute_and_reply   : 'Runs on the ' + this.w('one') + ', which sends back what it printed. The reply shows in the list below.'
        }[k]);
    },

    onSend: function () {
        var me = this, U = Rd.util.Ui, k = me.kind(), d = { action: k }, o = me.o, names = o.nodes.map(function (n) { return n.name; }).join(', '), cmd;
        if (k === 'predefined_command') {
            if (!me.lookup('predefined').getValue()) {
                me.lookup('predefined').setError('Pick a command');
                return;
            }
            me.lookup('predefined').setError(null);
            d.predefined_command_id = me.lookup('predefined').getValue();
            cmd = me.lookup('predefined').getSelection() ? me.lookup('predefined').getSelection().get('text') : 'the command';
        } else {
            cmd = String(me.lookup('command').getValue() || '').trim();
            if (!cmd) {
                me.lookup('command').setError('Type a command');
                return;
            }
            me.lookup('command').setError(null);
            d.command = cmd;
        }
        U.confirm('Run command', 'Run <b>' + U.esc(cmd) + '</b> on <b>' + U.esc(names) + '</b>?', function (b) {
            if (b !== 'yes') { return; }
            me.lookup('sendBtn').disable();
            me.api().runCommand(o.nodes.map(function (n) { return n.id; }), d).then(function () {
                if (me.destroyed) { return; }
                me.lookup('sendBtn').enable();
                me.lookup('command').setValue('');
                U.toast('Sent to ' + names + ': it runs when the ' + me.w('one') + ' picks it up');
                if (o.nodes.length === 1) { me.loadHistory(); }
                if (o.sent) { o.sent(); }
            }, function (err) {
                if (me.destroyed) { return; }
                me.lookup('sendBtn').enable();
                U.toast(U.errorText(err, 'Could not send the command'));
            });
        });
    },

    loadHistory: function () {
        var me = this, o = me.o, id, U = Rd.util.Ui;
        if (!o || o.nodes.length !== 1) { return; }
        id = o.nodes[0].id;
        me.lookup('histReload').setIconCls('x-fa fa-sync-alt fa-spin');
        me.api().nodeActions(id, 25).then(function (r) {
            if (me.destroyed || me.o !== o) { return; }
            me.lookup('histReload').setIconCls('x-fa fa-sync-alt');
            me.lookup('histTitle').setHtml('Sent to this ' + me.w('one') + ' <span class="rd-muted">' + (r.total > r.items.length ? 'latest ' + r.items.length + ' of ' + r.total : r.items.length) + '</span>');
            me.lookup('history').setHtml(r.items.length ? r.items.map(function (a) {
                var reply = a.reply && String(a.reply).trim();
                return '<div class="rd-meshcmd-row' + (reply ? ' has-reply' : '') + '"' + (reply ? ' title="Show the reply" tabindex="0"' : '') + '>' +
                    '<div class="top"><span class="c mono">' + U.esc(a.command) + '</span>' + me.status(a.status) + '</div>' +
                    '<div class="s">' + U.esc({ execute: 'Command', execute_and_reply: 'Command with reply' }[a.action] || a.action) + ' · sent ' + U.esc(a.created_in_words || '') +
                    (a.status !== 'awaiting' && a.modified_in_words ? ' · ' + U.esc(a.status) + ' ' + U.esc(a.modified_in_words) : '') +
                    (reply ? ' · <span class="more">reply <i class="x-fa fa-chevron-down"></i></span>' : '') + '</div>' +
                    (reply ? '<pre class="reply">' + U.esc(reply) + '</pre>' : '') + '</div>';
            }).join('') : '<p class="rd-muted">Nothing sent to this ' + me.w('one') + ' yet.</p>');
        }, function (err) {
            if (me.destroyed) { return; }
            me.lookup('histReload').setIconCls('x-fa fa-sync-alt');
            me.lookup('history').setHtml('<p class="rd-err">' + U.esc(U.errorText(err, 'Could not load the commands')) + '</p>');
        });
    },

    status: function (s) {
        var c = { awaiting: 'warn', fetched: 'info', replied: 'ok' }[s] || '';
        return '<span class="rd-pill ' + c + '">' + Rd.util.Ui.esc({ awaiting: 'Waiting', fetched: 'Picked up', replied: 'Replied' }[s] || s) + '</span>';
    },

    close: function () {
        this.o = null;
        this.getView().hide();
    }
});
