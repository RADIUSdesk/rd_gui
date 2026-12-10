/** An unknown RADIUS client (unknown-dynamic-clients/index.json). */
Ext.define('Rd.model.mUnknownClient', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        'nasidentifier', 'calledstationid', 'last_contact', 'last_contact_human', 'last_contact_ip',
        'country_code', 'country_name', 'city', 'postal_code'
    ]
});
