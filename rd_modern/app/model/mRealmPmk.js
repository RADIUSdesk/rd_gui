/** A PMK of a realm SSID (realm-ssids/index.json): worked out from a permanent user's PPSK and the SSID name. */
Ext.define('Rd.model.mRealmPmk', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        'realm_id', 'realm_ssid_id', 'realm_ssid_name', 'ppsk', 'pmk',
        'created', 'modified', 'created_in_words', 'modified_in_words'
    ]
});
