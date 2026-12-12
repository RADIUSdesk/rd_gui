/** One AP's page (Rd.view.aps.pnlAp); the head comes from cAps.summary (the AP as the list has it). */
Ext.define('Rd.view.aps.vcAp', {
    extend  : 'Rd.view.common.vcSidePage',
    alias   : 'controller.vcAp',

    requires: [
        'Rd.view.common.vcSidePage',
        'Rd.view.meshes.MeshMonitor'
    ],

    API     : 'cAps',
    ID_KEY  : 'apId',
    NOUN    : 'access point',

    headHtml: function (d) {
        var U = Rd.util.Ui, S = Rd.util.Session, P = Rd.getApplication().getController('cApProfiles'), sub = [], crumb;
        crumb = '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#' + P.listHash() + '">AP profiles</a>' +
            (d ? ' › <a href="#' + P.pageHash(d.ap_profile_id) + '">' + U.esc(d.ap_profile) + '</a>' : '') + '</div>';
        if (d) {
            sub.push(U.esc(d.hw_human || d.hardware || ''));
            sub.push(Rd.view.meshes.gridMeshes.seenHtml(!d.last_contact ? 'never' : d.state === 'up' ? 'online' : 'offline',
                d.last_contact ? 'Last seen ' + d.last_contact_human : '', d.last_contact));
            if (Rd.view.meshes.MeshMonitor.rebootPending(d)) {
                sub.push(Rd.view.meshes.MeshMonitor.rebootHtml(d));
            }
            if (d.admin_state && d.admin_state !== 'active') {
                sub.push(Rd.view.aps.gridApList.adminHtml(d.admin_state));
            }
        }
        return crumb + '<h1>' + (d ? U.esc(d.name) : 'Access point ' + U.esc(this.shownId)) + '</h1>' +
            '<p class="rd-meshsub">' + (sub.length ? sub.join('<span class="sep">·</span>') : '&nbsp;') + '</p>';
    }
});
