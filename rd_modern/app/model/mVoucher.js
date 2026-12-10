Ext.define('Rd.model.mVoucher', {
    extend: 'Ext.data.Model',
    fields: [
        { name: 'id',           type: 'int'     },
        { name: 'name',         type: 'string'  },
        { name: 'password',     type: 'string'  },
        { name: 'batch',        type: 'string'  },
        { name: 'status',       type: 'string'  },     // new | used | depleted | expired
        { name: 'realm',        type: 'string'  },
        { name: 'realm_id' },
        { name: 'profile',      type: 'string'  },
        { name: 'profile_id' },
        'perc_time_used',
        'perc_data_used',
        'data_used', 'data_cap', 'time_used', 'time_cap',
        { name: 'last_accept_time' },
        { name: 'last_accept_time_in_words', type: 'string' },
        { name: 'last_accept_nas' },
        { name: 'last_reject_time' },
        { name: 'last_reject_time_in_words', type: 'string' },
        { name: 'last_reject_nas' },
        { name: 'last_reject_message' },
        { name: 'last_seen' },   // {status: online|offline|never, span}
        { name: 'framedipaddress' },
        { name: 'extra_name',   type: 'string'  },
        { name: 'extra_value',  type: 'string'  },
        { name: 'expire' },
        { name: 'expire_in_words', type: 'string' },
        { name: 'time_valid',   type: 'string'  },     // "d-hh-mm-ss" after first login, '' when not used
        { name: 'time_valid_in_words', type: 'string' },
        { name: 'created' },
        { name: 'modified' },
        { name: 'created_in_words',  type: 'string' },
        { name: 'modified_in_words', type: 'string' },
        { name: 'cloud_id' },
        { name: 'update',       type: 'bool'    },
        { name: 'delete',       type: 'bool'    }
    ]
});
