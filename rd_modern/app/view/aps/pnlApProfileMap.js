/**
 * Monitor › Map of an AP profile: the mesh map (Rd.view.meshes.pnlMeshMap, Leaflet and
 * OpenStreetMap) with the profile's access points, coloured by state, without mesh links.
 * "Place APs" drags them into place and saves the positions in one go.
 */
Ext.define('Rd.view.aps.pnlApProfileMap', {
    extend      : 'Rd.view.meshes.pnlMeshMap',
    xtype       : 'pnlApProfileMap',

    requires    : ['Rd.view.aps.vcApProfileMap'],

    config      : {
        apProfileId : null
    },

    controller  : 'vcApProfileMap'
});
