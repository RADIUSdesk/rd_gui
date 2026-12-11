/** A device that asked for a MESHdesk / APdesk config but is in no mesh or AP profile (unknown-nodes/index.json). */
Ext.define('Rd.model.mUnknownNode', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        'mac', 'vendor', 'from_ip', 'name', 'gateway',
        'last_contact', 'created', 'created_in_words', 'modified', 'modified_in_words',
        'new_server', 'new_server_status', 'new_server_protocol', 'new_mode', 'new_mode_status',
        'city', 'postal_code', 'state_name', 'country_name', 'country_code'
    ]
});
