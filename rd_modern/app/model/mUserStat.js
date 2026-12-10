/** One bar of a usage graph (user-stats/index.json): an hour (daily) or a day (weekly, monthly). */
Ext.define('Rd.model.mUserStat', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id', type: 'int' },
        { name: 'time_unit', type: 'string' },
        // The backend sends sums as strings, and null for an empty slot
        { name: 'data_in',  type: 'number', convert: function (v) { return parseFloat(v) || 0; } },
        { name: 'data_out', type: 'number', convert: function (v) { return parseFloat(v) || 0; } }
    ]
});
