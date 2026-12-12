/** Monitor › SQM stats of an AP (Classic's pnlApViewSqm): the exits of its profile that shape traffic with an SQM profile. */
Ext.define('Rd.view.aps.pnlApSqm', {
    extend      : 'Rd.view.aps.pnlApStats',
    xtype       : 'pnlApSqm',

    requires    : ['Rd.view.aps.pnlApStats', 'Rd.view.aps.vcApSqm'],

    controller  : 'vcApSqm',
    TITLE       : 'SQM stats',
    CHART_TITLES: ['Through the shaper', '']
});
