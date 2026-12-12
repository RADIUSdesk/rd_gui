/** Monitor › Clients of an AP (Rd.view.aps.pnlApClients). */
Ext.define('Rd.view.aps.vcApClients', {
    extend  : 'Rd.view.meshes.vcMeshDevices',
    alias   : 'controller.vcApClients',

    requires: ['Rd.view.meshes.vcMeshDevices'],

    api: function () {
        return Rd.getApplication().getController('cAps');
    },

    meshId: function () {
        return this.getView().getApId();
    },

    onReload: function () {
        this.choices = null;
        this.load();
        this.getView().up('pnlSidePage').getController().loadSummary();
    },

    /** An AP has no nodes: the column says how much the latest report had instead. */
    whereHtml: function (d) {
        var U = Rd.util.Ui;
        return d.l_tx_bytes || d.l_rx_bytes ? '<span class="rd-muted" title="Data in the latest report">Latest</span> ↓ ' + U.bytes(d.l_tx_bytes) + ' ↑ ' + U.bytes(d.l_rx_bytes) : '';
    },

    drawerOpts: function () {
        return {
            api     : this.api(),
            words   : {
                whole   : 'on this access point',
                here    : 'this AP profile',
                only    : 'Applies on the access points of this AP profile only.',
                nodes   : 'The access points get it with their next check-in.',
                scope   : 'This AP profile'
            }
        };
    }
});
