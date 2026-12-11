/**
 * A node as node-lists/index.json sends it (Classic's "Nodes" tab of MESHdesk): the nodes row,
 * its mesh name, model (hw_human, hw_photo), state (up / down), when it was last seen, where
 * it reports from, and its last 24 hours (dayuptimehist: 10 up, -10 down; uptimhistpct:
 * minutes up, minutes down).
 */
Ext.define('Rd.model.mMeshNodeList', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'mesh_id', type: 'int' },
        'name', 'description', 'mac', 'hardware', 'hw_human', 'hw_photo', 'ip', 'mesh',
        'last_contact', 'last_contact_human', 'last_contact_from_ip', 'state', 'gateway',
        'config_fetched', 'config_fetched_human', 'country_code', 'country_name', 'city',
        { name: 'enable_alerts', type: 'bool' },
        { name: 'enable_overviews', type: 'bool' },
        { name: 'enable_schedules', type: 'bool' },
        'dayuptimehist', 'uptimhistpct', 'created', 'modified'
    ]
});
