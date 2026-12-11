/**
 * Permanent users → BYOD (layout in Rd.view.common.pnlList). Tapping a row routes to
 * #cloud/:cloudId/devices/:id, which opens the pnlDevice drawer.
 */
Ext.define('Rd.view.devices.pnlDevices', {
    extend      : 'Rd.view.common.pnlList',
    xtype       : 'pnlDevices',

    requires    : [
        'Rd.view.devices.vcDevices',
        'Rd.view.devices.gridDevices'
    ],

    controller          : 'vcDevices',
    pageTitle           : 'BYOD',
    searchPlaceholder   : 'Search MAC address',
    gridXtype           : 'gridDevices',

    toolbarFilters: [{
        xtype       : 'textfield',
        reference   : 'fOwner',
        cls         : 'rd-chip rd-chip-text',
        width       : 200,
        label       : 'Owner',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        placeholder : 'Any',
        clearable   : true,
        listeners   : { change: { fn: 'onOwnerChange', buffer: 400 } }
    }, {
        xtype       : 'selectfield',
        reference   : 'fActive',
        cls         : 'rd-chip',
        width       : 170,
        label       : 'Status',
        labelAlign  : 'left',
        labelWidth  : 'auto',
        autoSelect  : false,
        value       : '',
        options     : [
            { text: 'Any',      value: '' },
            { text: 'Active',   value: '1' },
            { text: 'Disabled', value: '0' }
        ],
        listeners   : { change: 'applyFilters' }
    }]
});
