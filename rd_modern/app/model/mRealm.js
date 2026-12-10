/**
 * A realm. The realm pickers (index-cloud.json) only fill id and name; the Realms list
 * (realms/index.json) sends every column of the realms table plus the update / delete rights.
 */
Ext.define('Rd.model.mRealm', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id' },
        { name: 'name', type: 'string' },
        { name: 'cloud_id' },
        { name: 'suffix' },
        { name: 'suffix_permanent_users', type: 'bool' },
        { name: 'suffix_vouchers', type: 'bool' },
        { name: 'suffix_devices', type: 'bool' },
        'phone', 'fax', 'cell', 'email', 'url',
        'street_no', 'street', 'town_suburb', 'city', 'country', 'lat', 'lon',
        'twitter', 'facebook', 'youtube', 'google_plus', 'linkedin',
        't_c_title', 't_c_content', 'icon_file_name',
        'created', 'modified', 'created_in_words', 'modified_in_words',
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
