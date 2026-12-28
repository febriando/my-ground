export type BaseLayerKey =
    | 'satellite'
    | 'street'
    | 'opentopomap'
    | 'esri_topo'
    | 'shaded_relief'
    | 'carto_voyager'
    | 'carto_dark';

export interface BaseMapDef {
    key: BaseLayerKey;
    label: string;
    leafletUrl: string;
    maplibreUrl: string;
    attr: string;
    maxNativeZoom: number;
}

export const BASE_MAPS: BaseMapDef[] = [
    {
        key: 'satellite',
        label: 'Satelit (Esri Imagery)',
        leafletUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        maplibreUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles © Esri — Maxar, Earthstar Geographics',
        maxNativeZoom: 16,
    },
    {
        key: 'street',
        label: 'Peta Jalan (OSM)',
        leafletUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        maplibreUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '© OpenStreetMap contributors',
        maxNativeZoom: 18,
    },
    {
        key: 'opentopomap',
        label: 'Topografi & Kontur (OpenTopoMap)',
        leafletUrl: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        maplibreUrl: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
        attr: '© OpenStreetMap, SRTM | Style: © OpenTopoMap (CC-BY-SA)',
        maxNativeZoom: 16,
    },
    {
        key: 'esri_topo',
        label: 'Esri Topografi (Modern)',
        leafletUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        maplibreUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles © Esri — HERE, Garmin, USGS',
        maxNativeZoom: 17,
    },
    {
        key: 'shaded_relief',
        label: 'Relief Elevasi (Shaded DEM)',
        leafletUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
        maplibreUrl:
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles © Esri — World Shaded Relief',
        maxNativeZoom: 13,
    },
    {
        key: 'carto_voyager',
        label: 'Carto Voyager (Bersih)',
        leafletUrl:
            'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
        maplibreUrl:
            'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
        attr: '© OpenStreetMap © CARTO',
        maxNativeZoom: 19,
    },
    {
        key: 'carto_dark',
        label: 'Carto Dark (GIS Gelap)',
        leafletUrl:
            'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        maplibreUrl:
            'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
        attr: '© OpenStreetMap © CARTO',
        maxNativeZoom: 19,
    },
];

export function resolveBaseLayerKey(key?: string): BaseLayerKey {
    if (key === 'terrain') return 'opentopomap';
    const found = BASE_MAPS.find((b) => b.key === key);
    return found ? found.key : 'satellite';
}

export function getBaseMap(key: BaseLayerKey): BaseMapDef {
    return BASE_MAPS.find((b) => b.key === key) ?? BASE_MAPS[0];
}
