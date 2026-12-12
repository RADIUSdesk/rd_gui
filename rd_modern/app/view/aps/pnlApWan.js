/**
 * Monitor › WAN stats of an AP (Classic's pnlApViewWan): the interfaces of its Multi-WAN
 * profile as mwan3 on the AP last reported them (online, in use, tracking), with their traffic
 * and, for LTE and Wi-Fi uplinks, the latest signal. The AP keeps an hour at most, so the
 * span is 15, 30 or 60 minutes.
 */
Ext.define('Rd.view.aps.pnlApWan', {
    extend      : 'Rd.view.aps.pnlApStats',
    xtype       : 'pnlApWan',

    requires    : ['Rd.view.aps.pnlApStats', 'Rd.view.aps.vcApWan'],

    controller  : 'vcApWan',
    TITLE       : 'WAN stats',
    CHART_TITLES: ['Received', 'Sent'],
    noSpan      : true,

    extraTools: function () {
        return [{ xtype: 'component', flex: 1 }, {
            xtype       : 'segmentedbutton',
            reference   : 'wanSpan',
            cls         : 'rd-seg',
            allowDepress: false,
            value       : 'small',
            items       : [{ text: '15 min', value: 'small' }, { text: '30 min', value: 'medium' }, { text: '60 min', value: 'large' }],
            listeners   : { change: 'onWanSpan' }
        }];
    }
});
