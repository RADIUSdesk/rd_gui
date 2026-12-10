/**
 * Permanent users CSV import failures (Classic's "CSV Import Failure Report"). Its own page under
 * Permanent users; layout in Rd.view.common.pnlList.
 */
Ext.define('Rd.view.permanentUsers.pnlImportFailures', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlImportFailures',

    requires    : [
        'Rd.view.permanentUsers.vcImportFailures',
        'Rd.view.permanentUsers.gridImportFailures'
    ],

    controller          : 'vcImportFailures',
    pageTitle           : 'CSV import failures',
    searchPlaceholder   : 'Search identifier',
    gridXtype           : 'gridImportFailures',

    toolbarFilters: [{
        xtype       : 'selectfield',
        reference   : 'fType',
        cls         : 'rd-chip',
        width       : 170,
        label       : 'Type',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [
            { text: 'Any',        value: '' },
            { text: 'Pre-check',  value: 'pre_check' },
            { text: 'Validation', value: 'validation' },
            { text: 'Not saved',  value: 'exception' }
        ],
        listeners   : { change: 'applyFilters' }
    }]
});
