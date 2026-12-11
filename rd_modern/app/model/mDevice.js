/** A BYOD device as devices/index.json sends it (the devices table plus the owner's username). */
Ext.define('Rd.model.mDevice', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        'description',
        { name: 'active', type: 'bool' },
        'last_accept_time', 'last_accept_time_in_words', 'last_reject_time', 'last_reject_time_in_words',
        'last_accept_nas', 'last_reject_nas', 'last_reject_message',
        'permanent_user_id', 'permanent_user', 'realm', 'realm_id', 'profile', 'profile_id',
        'perc_time_used', 'perc_data_used', 'data_used', 'data_cap', 'time_used', 'time_cap',
        'time_cap_type', 'data_cap_type', 'from_date', 'to_date', 'last_contact',
        'created', 'created_in_words', 'modified', 'modified_in_words'
    ]
});
