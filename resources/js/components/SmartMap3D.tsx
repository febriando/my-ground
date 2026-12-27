import * as maplibregl from 'maplibre-gl';
import {
    Compass,
    Layers,
    Mountain,
    Pause,
    Play,
    RotateCcw,
    RotateCw,
    Waves,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { floodBadgeStyle, formatIDR, parseGeoJSONPolygon } from '../lib/format';
import {
    type InaRiskLayerKey,
    inariskTileTemplate,
} from '../lib/inarisk';
import type { FloodScenario, Property } from '../types/property';

type BaseLayer3D = 'satellite' | 'street' | 'terrain';

const FLOOD_EXTRUSION_STYLES: Record<string, { color: string; heightM: number }> = {
    ringan: { color: '#38BDF8', heightM: 2.2 },
    sedang: { color: '#FBBF24', heightM: 4.5 },
    tinggi: { color: '#FB923C', heightM: 8.0 },
    ekstrem: { color: '#EF4444', heightM: 12.5 },
};

interface SmartMap3DProps {
    properties: Property[];
    selectedSlug?: string;
    heightClass?: string;
    defaultLayer?: BaseLayer3D;
    showBoundary?: boolean;
    activeFloodLevel?: 'none' | 'ringan' | 'sedang' | 'tinggi' | 'ekstrem';
    inaRiskLayer?: InaRiskLayerKey;
    onSelectProperty?: (p: Property) => void;
}

function checkWebGLSupport(): boolean {
    if (typeof document === 'undefined') return true;
    try {
        const canvas = document.createElement('canvas');
        return Boolean(
            window.WebGLRenderingContext &&
                (canvas.getContext('webgl2') || canvas.getContext('webgl')),
        );
    } catch {
        return false;
    }
}

function toLngLatRing(raw?: string | null): [number, number][] | null {
    const latLng = parseGeoJSONPolygon(raw);
    if (latLng.length < 3) return null;
    const ring: [number, number][] = latLng.map(([lat, lng]) => [lng, lat]);
    const first = ring[0];
    const last = ring[ring.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([first[0], first[1]]);
    }
    return ring;
}

export default function SmartMap3D({
    properties,
    selectedSlug,
    heightClass = 'h-[560px]',
    defaultLayer = 'satellite',
    showBoundary = true,
    activeFloodLevel = 'none',
    inaRiskLayer = 'none',
    onSelectProperty,
}: SmartMap3DProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const markersRef = useRef<maplibregl.Marker[]>([]);
    const loadedRef = useRef(false);

    const [webglOk] = useState<boolean>(() => checkWebGLSupport());
    const [layerKey, setLayerKey] = useState<BaseLayer3D>(defaultLayer);
    const [terrainEnabled, setTerrainEnabled] = useState(true);
    const [exaggeration, setExaggeration] = useState(1.8);
    const [pitch, setPitch] = useState(58);
    const [orbiting, setOrbiting] = useState(false);

    const activeProperty = useMemo(() => {
        if (selectedSlug) {
            return properties.find((p) => p.slug === selectedSlug) ?? properties[0] ?? null;
        }
        return properties[0] ?? null;
    }, [properties, selectedSlug]);

    const boundaryFC = useMemo(() => {
        const features = properties
            .filter((p) => p.boundary?.polygon_geojson && showBoundary)
            .map((p) => {
                const ring = toLngLatRing(p.boundary?.polygon_geojson);
                if (!ring) return null;
                const isLand = p.property_type === 'tanah' || p.building_area <= 0;
                const height = isLand ? 1.5 : Math.max(4, (p.floors || 1) * 3.8);
                const isSelected = p.slug === selectedSlug;
                return {
                    type: 'Feature' as const,
                    properties: {
                        id: p.id,
                        title: p.title,
                        height,
                        color: isSelected ? '#16A34A' : isLand ? '#0284C7' : '#0B1F3A',
                    },
                    geometry: {
                        type: 'Polygon' as const,
                        coordinates: [ring],
                    },
                };
            })
            .filter((f): f is NonNullable<typeof f> => f !== null);

        return {
            type: 'FeatureCollection' as const,
            features,
        };
    }, [properties, showBoundary, selectedSlug]);

    const floodFC = useMemo(() => {
        if (activeFloodLevel === 'none') {
            return { type: 'FeatureCollection' as const, features: [] };
        }
        const style = FLOOD_EXTRUSION_STYLES[activeFloodLevel] ?? FLOOD_EXTRUSION_STYLES.ringan;
        const features = properties
            .map((p) => {
                const sc: FloodScenario | undefined = p.flood_scenarios?.find(
                    (s) => s.level === activeFloodLevel,
                );
                if (!sc) return null;
                const ring = toLngLatRing(sc.polygon_geojson);
                if (!ring) return null;
                return {
                    type: 'Feature' as const,
                    properties: {
                        id: p.id,
                        label: sc.label,
                        color: style.color,
                        height: style.heightM,
                    },
                    geometry: {
                        type: 'Polygon' as const,
                        coordinates: [ring],
                    },
                };
            })
            .filter((f): f is NonNullable<typeof f> => f !== null);

        return {
            type: 'FeatureCollection' as const,
            features,
        };
    }, [properties, activeFloodLevel]);

    // Init MapLibre GL 3D map once
    useEffect(() => {
        if (!webglOk || !containerRef.current || mapRef.current) return;

        const initialLng = activeProperty?.location?.longitude ?? 106.8272;
        const initialLat = activeProperty?.location?.latitude ?? -6.1754;
        const initialZoom = activeProperty?.location ? 15.6 : 5;

        const map = new maplibregl.Map({
            container: containerRef.current,
            center: [initialLng, initialLat],
            zoom: initialZoom,
            pitch,
            bearing: -24,
            maxPitch: 78,
            style: {
                version: 8,
                sources: {
                    satellite: {
                        type: 'raster',
                        tiles: [
                            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                        ],
                        tileSize: 256,
                        attribution: 'Esri World Imagery',
                    },
                    street: {
                        type: 'raster',
                        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                        tileSize: 256,
                        attribution: 'OpenStreetMap contributors',
                    },
                    terrainBase: {
                        type: 'raster',
                        tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
                        tileSize: 256,
                        attribution: 'OpenTopoMap',
                    },
                    terrainDem: {
                        type: 'raster-dem',
                        tiles: [
                            'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
                        ],
                        tileSize: 256,
                        encoding: 'terrarium',
                        maxzoom: 15,
                    },
                    boundaries: {
                        type: 'geojson',
                        data: boundaryFC,
                    },
                    floods: {
                        type: 'geojson',
                        data: floodFC,
                    },
                },
                layers: [
                    {
                        id: 'sat-layer',
                        type: 'raster',
                        source: 'satellite',
                        layout: { visibility: defaultLayer === 'satellite' ? 'visible' : 'none' },
                    },
                    {
                        id: 'street-layer',
                        type: 'raster',
                        source: 'street',
                        layout: { visibility: defaultLayer === 'street' ? 'visible' : 'none' },
                    },
                    {
                        id: 'terrain-base-layer',
                        type: 'raster',
                        source: 'terrainBase',
                        layout: { visibility: defaultLayer === 'terrain' ? 'visible' : 'none' },
                    },
                    {
                        id: 'flood-3d-layer',
                        type: 'fill-extrusion',
                        source: 'floods',
                        paint: {
                            'fill-extrusion-color': ['get', 'color'],
                            'fill-extrusion-height': ['get', 'height'],
                            'fill-extrusion-base': 0,
                            'fill-extrusion-opacity': 0.58,
                        },
                    },
                    {
                        id: 'boundary-3d-layer',
                        type: 'fill-extrusion',
                        source: 'boundaries',
                        paint: {
                            'fill-extrusion-color': ['get', 'color'],
                            'fill-extrusion-height': ['get', 'height'],
                            'fill-extrusion-base': 0,
                            'fill-extrusion-opacity': 0.78,
                        },
                    },
                    {
                        id: 'boundary-outline-layer',
                        type: 'line',
                        source: 'boundaries',
                        paint: {
                            'line-color': '#16A34A',
                            'line-width': 2.5,
                        },
                    },
                ],
                terrain: {
                    source: 'terrainDem',
                    exaggeration,
                },
            },
        });

        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');

        map.on('load', () => {
            loadedRef.current = true;
            const bSrc = map.getSource('boundaries') as maplibregl.GeoJSONSource | undefined;
            if (bSrc) bSrc.setData(boundaryFC);
            const fSrc = map.getSource('floods') as maplibregl.GeoJSONSource | undefined;
            if (fSrc) fSrc.setData(floodFC);
        });

        map.on('pitchend', () => {
            setPitch(Math.round(map.getPitch()));
        });

        mapRef.current = map;

        return () => {
            markersRef.current.forEach((m) => m.remove());
            markersRef.current = [];
            loadedRef.current = false;
            map.remove();
            mapRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [webglOk]);

    // Update basemap raster visibility
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !loadedRef.current) return;
        const vis = (match: boolean) => (match ? 'visible' : 'none');
        if (map.getLayer('sat-layer')) {
            map.setLayoutProperty('sat-layer', 'visibility', vis(layerKey === 'satellite'));
        }
        if (map.getLayer('street-layer')) {
            map.setLayoutProperty('street-layer', 'visibility', vis(layerKey === 'street'));
        }
        if (map.getLayer('terrain-base-layer')) {
            map.setLayoutProperty('terrain-base-layer', 'visibility', vis(layerKey === 'terrain'));
        }
    }, [layerKey]);

    // Update terrain toggle & exaggeration
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !loadedRef.current) return;
        if (terrainEnabled) {
            map.setTerrain({ source: 'terrainDem', exaggeration });
        } else {
            map.setTerrain(null);
        }
    }, [terrainEnabled, exaggeration]);

    // Update GeoJSON sources
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !loadedRef.current) return;
        const bSrc = map.getSource('boundaries') as maplibregl.GeoJSONSource | undefined;
        if (bSrc) bSrc.setData(boundaryFC);
    }, [boundaryFC]);

    useEffect(() => {
        const map = mapRef.current;
        if (!map || !loadedRef.current) return;
        const fSrc = map.getSource('floods') as maplibregl.GeoJSONSource | undefined;
        if (fSrc) fSrc.setData(floodFC);
    }, [floodFC]);

    // Toggle official InaRISK BNPB ArcGIS ImageServer overlay on 3D terrain
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !loadedRef.current) return;
        if (map.getLayer('inarisk-layer')) map.removeLayer('inarisk-layer');
        if (map.getSource('inarisk-src')) map.removeSource('inarisk-src');
        if (inaRiskLayer === 'none') return;

        const tpl = inariskTileTemplate(inaRiskLayer);
        if (!tpl) return;
        map.addSource('inarisk-src', {
            type: 'raster',
            tiles: [tpl],
            tileSize: 256,
            attribution: 'InaRISK BNPB (gis.bnpb.go.id)',
        });
        map.addLayer(
            {
                id: 'inarisk-layer',
                type: 'raster',
                source: 'inarisk-src',
                paint: { 'raster-opacity': 0.58 },
            },
            'flood-3d-layer',
        );
    }, [inaRiskLayer]);

    // Update markers & fly to selected property
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];

        properties.forEach((p) => {
            const loc = p.location;
            if (!loc) return;
            const score = p.risk?.flood_score ?? 0;
            const fs = floodBadgeStyle(score);
            const isSelected = p.slug === selectedSlug;

            const el = document.createElement('button');
            el.type = 'button';
            el.className = `smart-pin ${isSelected ? 'smart-pin-selected' : ''}`;
            el.style.background = isSelected ? '#0B1F3A' : fs.hex;
            el.style.cursor = 'pointer';
            el.textContent = formatIDR(p.price, true);
            el.title = `${p.title} — Elev. ${loc.elevation_m.toFixed(1)} mdpl`;
            el.onclick = () => {
                if (onSelectProperty) onSelectProperty(p);
                map.flyTo({
                    center: [loc.longitude, loc.latitude],
                    zoom: 16.2,
                    pitch,
                    essential: true,
                    duration: 1100,
                });
            };

            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat([loc.longitude, loc.latitude])
                .addTo(map);
            markersRef.current.push(marker);
        });
    }, [properties, selectedSlug, onSelectProperty, pitch]);

    // Fly when selectedSlug changes externally
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !selectedSlug) return;
        const target = properties.find((p) => p.slug === selectedSlug);
        if (!target?.location) return;
        map.flyTo({
            center: [target.location.longitude, target.location.latitude],
            zoom: 16.2,
            pitch,
            essential: true,
            duration: 1000,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedSlug]);

    // Auto orbit camera
    useEffect(() => {
        if (!orbiting) return;
        let frameId = 0;
        const step = () => {
            const map = mapRef.current;
            if (!map) return;
            map.setBearing((map.getBearing() + 0.35) % 360);
            frameId = requestAnimationFrame(step);
        };
        frameId = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frameId);
    }, [orbiting]);

    const handleResetCamera = () => {
        setOrbiting(false);
        const map = mapRef.current;
        if (!map) return;
        const loc = activeProperty?.location;
        setPitch(58);
        map.flyTo({
            center: loc ? [loc.longitude, loc.latitude] : [106.8272, -6.1754],
            zoom: loc ? 16 : 5,
            pitch: 58,
            bearing: -24,
            duration: 900,
        });
    };

    const rotateBy = (delta: number) => {
        const map = mapRef.current;
        if (!map) return;
        setOrbiting(false);
        map.easeTo({ bearing: map.getBearing() + delta, duration: 500 });
    };

    if (!webglOk) {
        return (
            <div className={`${heightClass} rounded border border-slate-300 bg-slate-100 flex items-center justify-center p-6 text-center`}>
                <div className="max-w-md space-y-2">
                    <div className="text-sm font-extrabold text-[#0B1F3A]">
                        Browser tidak mendukung WebGL untuk Peta 3D
                    </div>
                    <p className="text-xs text-slate-600">
                        Gunakan mode <strong>2D (Leaflet)</strong> atau aktifkan akselerasi hardware pada browser Anda.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative rounded border border-slate-200 overflow-hidden bg-[#0B1F3A]">
            <div ref={containerRef} className={`w-full ${heightClass}`} />

            {/* Top-Right Basemap & Orbit Controls */}
            <div className="absolute top-3 right-3 z-20 flex flex-col gap-2 items-end">
                <div className="bg-white border border-slate-300 rounded p-1 flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-500 ml-1" />
                    {(
                        [
                            { id: 'satellite', label: 'Satelit' },
                            { id: 'street', label: 'Jalan' },
                            { id: 'terrain', label: 'Kontur' },
                        ] as const
                    ).map((l) => (
                        <button
                            key={l.id}
                            type="button"
                            onClick={() => setLayerKey(l.id)}
                            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                layerKey === l.id
                                    ? 'bg-[#0B1F3A] text-white'
                                    : 'text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            {l.label}
                        </button>
                    ))}
                </div>

                <div className="bg-white border border-slate-300 rounded p-1 flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => rotateBy(-45)}
                        className="p-1.5 rounded text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Putar Kiri 45°"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setOrbiting((v) => !v)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                            orbiting
                                ? 'bg-[#15803D] text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }`}
                    >
                        {orbiting ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {orbiting ? 'Stop Orbit' : 'Orbit 360°'}
                    </button>
                    <button
                        type="button"
                        onClick={() => rotateBy(45)}
                        className="p-1.5 rounded text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Putar Kanan 45°"
                    >
                        <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={handleResetCamera}
                        className="px-2 py-1 rounded border-l border-slate-200 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer flex items-center gap-1"
                    >
                        <Compass className="w-3.5 h-3.5" /> Reset
                    </button>
                </div>
            </div>

            {/* Bottom-Left 3D Terrain & Pitch Controls */}
            <div className="absolute bottom-3 left-3 z-20 bg-white border border-slate-300 rounded p-2.5 w-64 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                    <label className="font-bold text-[#0B1F3A] flex items-center gap-1.5 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={terrainEnabled}
                            onChange={(e) => setTerrainEnabled(e.target.checked)}
                            className="accent-[#15803D]"
                        />
                        <Mountain className="w-3.5 h-3.5 text-[#15803D]" />
                        3D Terrain (DEM)
                    </label>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px]">
                        MapLibre 3D
                    </span>
                </div>

                <div>
                    <div className="flex justify-between font-semibold text-slate-600 mb-0.5">
                        <span>Kemiringan Kamera (Pitch)</span>
                        <span className="tabular-nums font-bold text-[#0B1F3A]">{pitch}°</span>
                    </div>
                    <input
                        type="range"
                        min={0}
                        max={75}
                        step={1}
                        value={pitch}
                        onChange={(e) => {
                            const v = Number(e.target.value);
                            setPitch(v);
                            mapRef.current?.setPitch(v);
                        }}
                        className="w-full accent-[#0B1F3A]"
                    />
                </div>

                {terrainEnabled && (
                    <div>
                        <div className="flex justify-between font-semibold text-slate-600 mb-0.5">
                            <span>Skala Elevasi Vertikal</span>
                            <span className="tabular-nums font-bold text-[#0B1F3A]">
                                {exaggeration.toFixed(1)}×
                            </span>
                        </div>
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.1}
                            value={exaggeration}
                            onChange={(e) => setExaggeration(Number(e.target.value))}
                            className="w-full accent-[#15803D]"
                        />
                    </div>
                )}
            </div>

            {activeFloodLevel !== 'none' && (
                <div className="absolute bottom-3 right-3 z-20 bg-white border border-amber-300 rounded px-3 py-1.5 text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5 text-amber-700" />
                    Volume Banjir 3D: {activeFloodLevel.toUpperCase()} (SIMULASI DEMO)
                </div>
            )}
        </div>
    );
}
