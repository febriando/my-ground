export type InaRiskLayerKey =
    | 'none'
    | 'risiko_banjir'
    | 'bahaya_banjir'
    | 'bahaya_longsor'
    | 'bahaya_gempa';

export interface InaRiskLayerDef {
    key: Exclude<InaRiskLayerKey, 'none'>;
    label: string;
    servicePath: string;
    portalUrl: string;
}

export const INARISK_LAYERS: InaRiskLayerDef[] = [
    {
        key: 'risiko_banjir',
        label: 'Risiko Banjir (InaRISK)',
        servicePath: 'layer_risiko_banjir/ImageServer',
        portalUrl: 'https://inarisk.bnpb.go.id',
    },
    {
        key: 'bahaya_banjir',
        label: 'Bahaya Banjir (InaRISK)',
        servicePath: 'layer_bahaya_banjir/ImageServer',
        portalUrl: 'https://inarisk.bnpb.go.id',
    },
    {
        key: 'bahaya_longsor',
        label: 'Bahaya Longsor (InaRISK)',
        servicePath: 'layer_bahaya_tanah_longsor/ImageServer',
        portalUrl: 'https://inarisk.bnpb.go.id',
    },
    {
        key: 'bahaya_gempa',
        label: 'Bahaya Gempa (InaRISK)',
        servicePath: 'layer_bahaya_gempa_bumi/ImageServer',
        portalUrl: 'https://inarisk.bnpb.go.id',
    },
];

export function inariskTileTemplate(key: Exclude<InaRiskLayerKey, 'none'>): string {
    const def = INARISK_LAYERS.find((l) => l.key === key);
    if (!def) return '';
    return `https://gis.bnpb.go.id/server/rest/services/inarisk/${def.servicePath}/exportImage?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image`;
}

export function tileXYZToMercatorBBox(x: number, y: number, z: number): string {
    const worldSize = 20037508.342789244 * 2;
    const res = worldSize / Math.pow(2, z);
    const minX = -20037508.342789244 + x * res;
    const maxX = minX + res;
    const maxY = 20037508.342789244 - y * res;
    const minY = maxY - res;
    return `${minX},${minY},${maxX},${maxY}`;
}
