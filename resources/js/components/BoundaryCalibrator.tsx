import { router } from '@inertiajs/react';
import L from 'leaflet';
import {
    ExternalLink,
    Layers,
    Move,
    Plus,
    RotateCcw,
    Save,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    BASE_MAPS,
    type BaseLayerKey,
    getBaseMap,
} from '../lib/basemaps';
import {
    googleEarthWebUrl,
    googleStreetViewUrl,
    parseGeoJSONPolygon,
    polygonAreaSqm,
    polygonPerimeterM,
} from '../lib/format';
import type { Property } from '../types/property';

interface BoundaryCalibratorProps {
    property: Property;
    onClose?: () => void;
}

function stripClosingPoint(ring: [number, number][]): [number, number][] {
    if (ring.length >= 4) {
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (
            Math.abs(first[0] - last[0]) < 1e-7 &&
            Math.abs(first[1] - last[1]) < 1e-7
        ) {
            return ring.slice(0, -1);
        }
    }
    return ring;
}

export default function BoundaryCalibrator({
    property,
    onClose,
}: BoundaryCalibratorProps) {
    const loc = property.location;
    const initLat = loc?.latitude ?? 3.5897;
    const initLng = loc?.longitude ?? 98.6738;

    const initVertices = useMemo<[number, number][]>(() => {
        const parsed = stripClosingPoint(
            parseGeoJSONPolygon(property.boundary?.polygon_geojson),
        );
        if (parsed.length >= 3) return parsed;
        const d = 0.00012;
        return [
            [initLat - d, initLng - d],
            [initLat - d, initLng + d],
            [initLat + d, initLng + d],
            [initLat + d, initLng - d],
        ];
    }, [property.boundary?.polygon_geojson, initLat, initLng]);

    const [center, setCenter] = useState<[number, number]>([initLat, initLng]);
    const [vertices, setVertices] = useState<[number, number][]>(initVertices);
    const [addMode, setAddMode] = useState(false);
    const [layerKey, setLayerKey] = useState<BaseLayerKey>('satellite');
    const [note, setNote] = useState(
        property.boundary?.accuracy_note ??
            'Dikalibrasi manual mengikuti batas visual di citra satelit.',
    );
    const [updateLandArea, setUpdateLandArea] = useState(false);
    const [saving, setSaving] = useState(false);

    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const tileRef = useRef<L.TileLayer | null>(null);
    const drawGroupRef = useRef<L.LayerGroup | null>(null);
    const addModeRef = useRef(addMode);

    useEffect(() => {
        addModeRef.current = addMode;
    }, [addMode]);

    // Init Leaflet editor map once
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;
        const map = L.map(containerRef.current, {
            center: [initLat, initLng],
            zoom: 18,
            maxZoom: 20,
            scrollWheelZoom: true,
        });
        const def = getBaseMap(layerKey);
        tileRef.current = L.tileLayer(def.leafletUrl, {
            attribution: def.attr,
            maxNativeZoom: def.maxNativeZoom,
            maxZoom: 20,
        }).addTo(map);
        drawGroupRef.current = L.layerGroup().addTo(map);

        map.on('click', (e: L.LeafletMouseEvent) => {
            if (!addModeRef.current) return;
            setVertices((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
        });

        mapRef.current = map;
        return () => {
            map.remove();
            mapRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch basemap
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        if (tileRef.current) map.removeLayer(tileRef.current);
        const def = getBaseMap(layerKey);
        tileRef.current = L.tileLayer(def.leafletUrl, {
            attribution: def.attr,
            maxNativeZoom: def.maxNativeZoom,
            maxZoom: 20,
        }).addTo(map);
        tileRef.current.bringToBack();
    }, [layerKey]);

    // Render draggable center pin, polygon, and draggable corner vertices
    useEffect(() => {
        const group = drawGroupRef.current;
        if (!group) return;
        group.clearLayers();

        if (vertices.length >= 3) {
            L.polygon(vertices, {
                color: '#16A34A',
                weight: 2.5,
                fillColor: '#16A34A',
                fillOpacity: 0.24,
            }).addTo(group);
        } else if (vertices.length === 2) {
            L.polyline(vertices, { color: '#16A34A', weight: 2.5 }).addTo(group);
        }

        // Draggable center pin
        const pin = L.marker(center, {
            draggable: true,
            icon: L.divIcon({
                className: '',
                html: '<div class="smart-pin" style="background:#0B1F3A;">Titik Utama</div>',
                iconSize: [0, 0],
                iconAnchor: [38, 12],
            }),
        });
        pin.on('dragend', () => {
            const p = pin.getLatLng();
            setCenter([Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6))]);
        });
        pin.addTo(group);

        // Draggable corner handles
        vertices.forEach((pt, idx) => {
            const handle = L.marker(pt, {
                draggable: true,
                icon: L.divIcon({
                    className: '',
                    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#15803D;border:2px solid #FFFFFF;color:#FFFFFF;font-size:9px;font-weight:800;display:flex;align-items:center;justify-content:center;cursor:move;box-shadow:0 1px 4px rgba(0,0,0,0.45);">${idx + 1}</div>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9],
                }),
            });
            handle.bindTooltip(
                `Sudut ${idx + 1} (seret untuk geser, klik 2× untuk hapus)`,
            );
            handle.on('dragend', () => {
                const p = handle.getLatLng();
                setVertices((prev) =>
                    prev.map((old, i) =>
                        i === idx
                            ? [Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6))]
                            : old,
                    ),
                );
            });
            handle.on('dblclick', () => {
                setVertices((prev) =>
                    prev.length > 3 ? prev.filter((_, i) => i !== idx) : prev,
                );
            });
            handle.addTo(group);
        });
    }, [center, vertices]);

    const areaSqm = useMemo(() => polygonAreaSqm(vertices), [vertices]);
    const perimeterM = useMemo(() => polygonPerimeterM(vertices), [vertices]);
    const areaDiffPct =
        property.land_area > 0
            ? ((areaSqm - property.land_area) / property.land_area) * 100
            : 0;

    const handleReset = () => {
        setCenter([initLat, initLng]);
        setVertices(initVertices);
        setAddMode(false);
    };

    const handleSave = () => {
        if (vertices.length < 3) return;
        const ring = [...vertices, vertices[0]].map(([lat, lng]) => [
            Number(lng.toFixed(6)),
            Number(lat.toFixed(6)),
        ]);
        const geojson = JSON.stringify({
            type: 'Polygon',
            coordinates: [ring],
        });

        setSaving(true);
        router.put(
            `/properti/${property.slug}/kalibrasi`,
            {
                latitude: center[0],
                longitude: center[1],
                polygon_geojson: geojson,
                area_sqm_calc: Math.round(areaSqm * 10) / 10,
                accuracy_note: note,
                update_land_area: updateLandArea,
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
                onSuccess: () => {
                    if (onClose) onClose();
                },
            },
        );
    };

    return (
        <div className="bg-white border-2 border-[#15803D] rounded p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#15803D] text-white rounded">
                            Mode Kalibrasi Bidang
                        </span>
                        <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                            Adjust Pin Koordinat &amp; Batas Tanah di Citra Satelit
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Seret pin biru untuk titik utama, seret sudut hijau bernomor untuk menyesuaikan pagar/batas tanah. Klik 2× sudut untuk menghapus.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href={googleEarthWebUrl(center[0], center[1])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded border border-slate-300 text-[11px] font-bold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                        <ExternalLink className="w-3 h-3" /> Google Earth Web
                    </a>
                    <a
                        href={googleStreetViewUrl(center[0], center[1])}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded border border-slate-300 text-[11px] font-bold text-[#0B1F3A] hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                        <ExternalLink className="w-3 h-3" /> Street View
                    </a>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setAddMode((v) => !v)}
                        className={`px-3 py-1.5 rounded font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                            addMode
                                ? 'bg-[#15803D] text-white'
                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                        }`}
                    >
                        {addMode ? <Plus className="w-3.5 h-3.5" /> : <Move className="w-3.5 h-3.5" />}
                        {addMode ? 'Klik Peta untuk Tambah Sudut' : 'Tambah Sudut'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                    </button>
                </div>

                <div className="bg-white border border-slate-300 rounded px-2 py-1 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-500" />
                    <select
                        value={layerKey}
                        onChange={(e) => setLayerKey(e.target.value as BaseLayerKey)}
                        className="text-[11px] font-bold text-[#0B1F3A] bg-white focus:outline-none cursor-pointer"
                    >
                        {BASE_MAPS.map((b) => (
                            <option key={b.key} value={b.key}>
                                {b.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="rounded border border-slate-300 overflow-hidden">
                <div ref={containerRef} className="w-full h-[460px]" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Luas Polygon Terhitung</div>
                    <div className="text-lg font-extrabold text-[#15803D] tabular-nums">
                        {areaSqm.toFixed(1)} m²
                    </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Keliling Bidang</div>
                    <div className="text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                        {perimeterM.toFixed(1)} m
                    </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Selisih vs Listing ({property.land_area} m²)</div>
                    <div className="text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                        {areaDiffPct >= 0 ? '+' : ''}
                        {areaDiffPct.toFixed(1)}%
                    </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded p-3">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Koordinat Pin Utama</div>
                    <div className="text-[11px] font-bold text-[#0B1F3A] tabular-nums mt-1">
                        {center[0].toFixed(6)}, {center[1].toFixed(6)}
                    </div>
                </div>
            </div>

            <div className="space-y-2.5 text-xs">
                <div>
                    <label className="block font-bold text-slate-700 mb-1">
                        Catatan Akurasi Kalibrasi
                    </label>
                    <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-xs"
                    />
                </div>
                <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={updateLandArea}
                        onChange={(e) => setUpdateLandArea(e.target.checked)}
                        className="accent-[#15803D]"
                    />
                    Perbarui angka Luas Tanah listing (`{property.land_area} m²` → `{Math.round(areaSqm)} m²`) sesuai hasil ukur polygon
                </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Tutup
                    </button>
                )}
                <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || vertices.length < 3}
                    className="px-5 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'Menyimpan...' : 'Simpan Kalibrasi ke Database'}
                </button>
            </div>
        </div>
    );
}
