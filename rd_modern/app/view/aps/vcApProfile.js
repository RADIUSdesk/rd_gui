/** One AP profile's page (Rd.view.aps.pnlApProfile); the head comes from cApProfiles.summary. */
Ext.define('Rd.view.aps.vcApProfile', {
    extend  : 'Rd.view.common.vcSidePage',
    alias   : 'controller.vcApProfile',

    requires: [
        'Rd.view.common.vcSidePage'
    ],

    API     : 'cApProfiles',
    ID_KEY  : 'apProfileId',
    NOUN    : 'AP profile',

    headHtml: function (d) {
        var U = Rd.util.Ui, S = Rd.util.Session, sub = [];
        if (d) {
            sub.push(d.ap_count ? d.ap_count + (d.ap_count === 1 ? ' access point' : ' access points') : 'No access points yet');
            if (d.ap_count) {
                sub.push(Rd.view.aps.gridApProfiles.apsHtml(d));
            }
        }
        return '<div class="rd-crumb">' + U.esc(S.cloudName || '') + ' › <a href="#' + this.api().listHash() + '">AP profiles</a></div>' +
            '<h1>' + (d ? U.esc(d.name) : 'AP profile ' + U.esc(this.shownId)) + '</h1><p class="rd-meshsub">' + (sub.length ? sub.join('<span class="sep">·</span>') : '&nbsp;') + '</p>';
    }
});
