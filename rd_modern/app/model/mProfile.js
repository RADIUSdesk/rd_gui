Ext.define('Rd.model.mProfile', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        { name: 'data_cap_in_profile', type: 'bool' },
        { name: 'time_cap_in_profile', type: 'bool' }
    ]
});
