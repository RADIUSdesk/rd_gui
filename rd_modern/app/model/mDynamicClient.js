/** A RADIUS client as dynamic-clients/index.json sends it (the table's columns plus realms and geo data). */
Ext.define('Rd.model.mDynamicClient', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        'nasidentifier', 'calledstationid', 'type', 'monitor', 'timezone',
        { name: 'active', type: 'bool' },
        { name: 'on_public_maps', type: 'bool' },
        'last_contact', 'last_contact_human', 'last_contact_ip',
        'country_code', 'country_name', 'city', 'postal_code',
        { name: 'realms' },
        { name: 'data_limit_active', type: 'bool' },
        { name: 'daily_data_limit_active', type: 'bool' },
        'data_used', 'data_cap', 'perc_data_used', 'daily_data_used', 'daily_data_cap', 'daily_perc_data_used',
        'lat', 'lon', 'created', 'modified',
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
