/**
 * An access point as aps/index.json sends it (Classic's "APs" tab of APdesk): the aps row, its
 * profile (ap_profile, ap_profile_id), model (hw_human, hw_photo), state (up / down), admin
 * state (active / suspended / inactive), when it was last seen and fetched its config, where it
 * reports from, its SSIDs (with users in the past hour) and its last 24 hours (dayuptimehist:
 * 10 up, -10 down; uptimhistpct: minutes up, minutes down).
 */
Ext.define('Rd.model.mAp', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'ap_profile_id', type: 'int' },
        'name', 'description', 'mac', 'hardware', 'hw_human', 'hw_photo', 'ap_profile',
        'last_contact', 'last_contact_human', 'last_contact_from_ip', 'state', 'admin_state', 'gateway',
        'config_fetched', 'config_fetched_human', 'config_state', 'lan_ip', 'lan_gw', 'lan_proto',
        'country_code', 'country_name', 'city', 'ssids',
        { name: 'enable_alerts', type: 'bool' },
        { name: 'enable_overviews', type: 'bool' },
        { name: 'enable_schedules', type: 'bool' },
        { name: 'override_flag', type: 'bool' },
        { name: 'reboot_flag', type: 'bool' },
        'dayuptimehist', 'uptimhistpct', 'created', 'modified',
        { name: 'update', type: 'bool' },
        { name: 'delete', type: 'bool' }
    ]
});
