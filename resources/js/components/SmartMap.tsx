import L from 'leaflet';
import {
    Layers,
    MapPin,
    Ruler,
    Trash2,
    Waves,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    amenityCategoryLabel,
    floodBadgeStyle,
    formatIDR,
    haversineMeters,
    parseGeoJSONPolygon,
} from '../lib/format';
import {
    INARISK_LAYERS,
    type InaRiskLayerKey,
    tileXYZToMercatorBBox,
} from '../lib/inarisk';
import type {
    FloodScenario,
    Property,
    PropertyAmenity,
} from '../types/property';

export type BaseLayerKey = 'satellite' | 'street' | 'terrain';

const TILE_LAYERS: Record<BaseLayerKey, { label: string; url: string; attr: string }> = {
    satellite: {
        label: 'Satelit',
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attr: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    },
    street: {
        label: 'Peta Jalan',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attr: '&copy; OpenStreetMap contributors',
    },
    terrain: {
        label: 'Topografi',
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attr: '&copy; OpenTopoMap (CC-BY-SA)',
    },
};

const FLOOD_COLORS: Record<string, { color: string; fill: string; opacity: number }> = {
    ringan: { color: '#0284C7', fill: '#38BDF8', opacity: 0.32 },
    sedang: { color: '#D97706', fill: '#FBBF24', opacity: 0.38 },
    tinggi: { color: '#EA580C', fill: '#FB923C', opacity: 0.44 },
    ekstrem: { color: '#B91C1C', fill: '#EF4444', opacity: 0.5 },
};

interface SmartMapProps {
    properties: Property[];
    selectedSlug?: string;
    heightClass?: string;
    defaultLayer?: BaseLayerKey;
    center?: [number, number];
    zoom?: number;
    showBoundary?: boolean;
    activeFloodLevel?: 'none' | 'ringan' | 'sedang' | 'tinggi' | 'ekstrem';
    inaRiskLayer?: InaRiskLayerKey;
    amenities?: PropertyAmenity[];
    showControls?: boolean;
    enableMeasure?: boolean;
    onSelectProperty?: (p: Property) => void;
    pickLocation?: { lat: number; lng: number } | null;
    onPickLocation?: (lat: number, lng: number) => void;
    drawPolygon?: boolean;
    drawnPoints?: [number, number][];
    onDrawnPointsChange?: (pts: [number, number][]) => void;
}

export default function SmartMap({
    properties,
    selectedSlug,
    heightClass = 'h-[480px]',
    defaultLayer = 'satellite',
    center,
    zoom = 5,
    showBoundary = true,
    activeFloodLevel = 'none',
    inaRiskLayer = 'none',
    amenities = [],
    showControls = true,
    enableMeasure = true,
    onSelectProperty,
    pickLocation,
    onPickLocation,
    drawPolygon = false,
    drawnPoints = [],
    onDrawnPointsChange,
}: SmartMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const tileRef = useRef<L.TileLayer | null>(null);
    const inariskRef = useRef<L.GridLayer | null>(null);
    const overlayGroupRef = useRef<L.LayerGroup | null>(null);
    const measureGroupRef = useRef<L.LayerGroup | null>(null);
    const pickGroupRef = useRef<L.LayerGroup | null>(null);

    const [layerKey, setLayerKey] = useState<BaseLayerKey>(defaultLayer);
    const [measuring, setMeasuring] = useState(false);
    const [measurePoints, setMeasurePoints] = useState<[number, number][]>([]);

    const measuringRef = useRef(measuring);
    const drawPolygonRef = useRef(drawPolygon);
    const onPickRef = useRef(onPickLocation);
    const onDrawnRef = useRef(onDrawnPointsChange);
    const drawnPointsRef = useRef(drawnPoints);

    useEffect(() => {
        measuringRef.current = measuring;
        drawPolygonRef.current = drawPolygon;
        onPickRef.current = onPickLocation;
        onDrawnRef.current = onDrawnPointsChange;
        drawnPointsRef.current = drawnPoints;
    }, [measuring, drawPolygon, onPickLocation, onDrawnPointsChange, drawnPoints]);

    // Init map once
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const initialCenter: [number, number] = center ?? [-2.5, 112.0];
        const map = L.map(containerRef.current, {
            center: initialCenter,
            zoom,
            scrollWheelZoom: true,
        });

        const tileDef = TILE_LAYERS[layerKey];
        tileRef.current = L.tileLayer(tileDef.url, {
            attribution: tileDef.attr,
            maxZoom: 19,
        }).addTo(map);

        overlayGroupRef.current = L.layerGroup().addTo(map);
        measureGroupRef.current = L.layerGroup().addTo(map);
        pickGroupRef.current = L.layerGroup().addTo(map);

        map.on('click', (e: L.LeafletMouseEvent) => {
            const pt: [number, number] = [e.latlng.lat, e.latlng.lng];
            if (measuringRef.current) {
                setMeasurePoints((prev) => [...prev, pt]);
                return;
            }
            if (drawPolygonRef.current && onDrawnRef.current) {
                onDrawnRef.current([...drawnPointsRef.current, pt]);
                return;
            }
            if (onPickRef.current) {
                onPickRef.current(e.latlng.lat, e.latlng.lng);
            }
        });

        mapRef.current = map;

        return () => {
            map.remove();
            mapRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch base tile layer
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        if (tileRef.current) {
            map.removeLayer(tileRef.current);
        }
        const tileDef = TILE_LAYERS[layerKey];
        tileRef.current = L.tileLayer(tileDef.url, {
            attribution: tileDef.attr,
            maxZoom: 19,
        }).addTo(map);
        tileRef.current.bringToBack();
    }, [layerKey]);

    // Toggle official InaRISK BNPB ArcGIS ImageServer overlay
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        if (inariskRef.current) {
            map.removeLayer(inariskRef.current);
            inariskRef.current = null;
        }
        if (inaRiskLayer === 'none') return;
        const def = INARISK_LAYERS.find((l) => l.key === inaRiskLayer);
        if (!def) return;

        const Grid = L.GridLayer.extend({
            createTile: (coords: L.Coords) => {
                const img = document.createElement('img');
                const bbox = tileXYZToMercatorBBox(coords.x, coords.y, coords.z);
                img.width = 256;
                img.height = 256;
                img.alt = '';
                img.crossOrigin = 'anonymous';
                img.style.opacity = '0.58';
                img.src = `https://gis.bnpb.go.id/server/rest/services/inarisk/${def.servicePath}/exportImage?bbox=${bbox}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&f=image`;
                return img;
            },
        });
        const layer = new (Grid as unknown as new () => L.GridLayer)();
        layer.addTo(map);
        inariskRef.current = layer;
    }, [inaRiskLayer]);

    // Render properties, boundaries, flood scenarios, and amenities
    useEffect(() => {
        const map = mapRef.current;
        const group = overlayGroupRef.current;
        if (!map || !group) return;
        group.clearLayers();

        const bounds: [number, number][] = [];

        properties.forEach((p) => {
            const loc = p.location;
            if (!loc) return;
            const latlng: [number, number] = [loc.latitude, loc.longitude];
            bounds.push(latlng);

            const isSelected = selectedSlug === p.slug;
            const floodScore = p.risk?.flood_score ?? 0;
            const floodStyle = floodBadgeStyle(floodScore);

            // Property boundary polygon
            if (showBoundary && p.boundary?.polygon_geojson && (isSelected || properties.length <= 3)) {
                const coords = parseGeoJSONPolygon(p.boundary.polygon_geojson);
                if (coords.length >= 3) {
                    L.polygon(coords, {
                        color: '#16A34A',
                        weight: 2,
                        dashArray: '5,4',
                        fillColor: '#16A34A',
                        fillOpacity: 0.16,
                    })
                        .bindTooltip(`Perkiraan batas tanah (~${p.land_area} m²) • DATA DEMO`, {
                            sticky: true,
                        })
                        .addTo(group);
                }
            }

            // Flood simulation overlay
            if (activeFloodLevel !== 'none' && p.flood_scenarios) {
                const sc: FloodScenario | undefined = p.flood_scenarios.find(
                    (s) => s.level === activeFloodLevel,
                );
                if (sc) {
                    const fCoords = parseGeoJSONPolygon(sc.polygon_geojson);
                    const style = FLOOD_COLORS[sc.level] ?? FLOOD_COLORS.ringan;
                    if (fCoords.length >= 3) {
                        L.polygon(fCoords, {
                            color: style.color,
                            weight: 2,
                            fillColor: style.fill,
                            fillOpacity: style.opacity,
                        })
                            .bindTooltip(
                                `SIMULASI DEMO • ${sc.label}: ${sc.depth_cm_min}–${sc.depth_cm_max} cm`,
                                { sticky: true },
                            )
                            .addTo(group);
                    }
                }
            }

            const pinHtml = `<div class="smart-pin ${isSelected ? 'smart-pin-selected' : ''}" style="background:${
                isSelected ? '#0B1F3A' : floodStyle.hex
            };">${formatIDR(p.price, true)}</div>`;

            const marker = L.marker(latlng, {
                icon: L.divIcon({
                    className: '',
                    html: pinHtml,
                    iconSize: [0, 0],
                    iconAnchor: [38, 12],
                }),
            });

            const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${loc.latitude},${loc.longitude}`;
            marker.bindPopup(`
                <div style="min-width:210px;font-family:sans-serif;">
                    <div style="font-size:10px;font-weight:700;color:#B45309;margin-bottom:3px;">DATA DEMO • ${p.certificate_status}</div>
                    <div style="font-size:13px;font-weight:700;color:#0B1F3A;margin-bottom:2px;">${p.title}</div>
                    <div style="font-size:12px;font-weight:800;color:#15803D;margin-bottom:4px;">${formatIDR(p.price)}</div>
                    <div style="font-size:11px;color:#475569;margin-bottom:6px;">${loc.district}, ${loc.city} • Elev. ${loc.elevation_m.toFixed(1)} mdpl • Banjir ${floodScore}/100</div>
                    <div style="display:flex;gap:6px;">
                        <a href="/properti/${p.slug}" style="flex:1;text-align:center;background:#0B1F3A;color:#fff;padding:5px 8px;border-radius:4px;font-size:11px;font-weight:600;text-decoration:none;">Detail</a>
                        <a href="${streetViewUrl}" target="_blank" rel="noopener noreferrer" style="text-align:center;border:1px solid #cbd5e1;color:#0f172a;padding:5px 8px;border-radius:4px;font-size:11px;font-weight:600;text-decoration:none;">Street View</a>
                    </div>
                </div>
            `);

            marker.on('click', () => {
                if (onSelectProperty) onSelectProperty(p);
            });

            marker.addTo(group);
        });

        // Nearby amenities
        amenities.forEach((a) => {
            L.circleMarker([a.latitude, a.longitude], {
                radius: 6,
                color: '#0B1F3A',
                weight: 1.5,
                fillColor: '#FFFFFF',
                fillOpacity: 1,
            })
                .bindTooltip(
                    `${amenityCategoryLabel(a.category)}: ${a.name} (${a.distance_m} m)`,
                )
                .addTo(group);
        });

        if (selectedSlug) {
            const target = properties.find((p) => p.slug === selectedSlug);
            if (target?.location) {
                map.setView([target.location.latitude, target.location.longitude], Math.max(zoom, 15));
            }
        } else if (!center && bounds.length > 0) {
            if (bounds.length === 1) {
                map.setView(bounds[0], zoom > 10 ? zoom : 16);
            } else {
                map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
            }
        }
    }, [properties, selectedSlug, showBoundary, activeFloodLevel, amenities, onSelectProperty, center, zoom]);

    // Render distance measurement polyline
    useEffect(() => {
        const group = measureGroupRef.current;
        if (!group) return;
        group.clearLayers();
        if (measurePoints.length === 0) return;

        measurePoints.forEach((pt, idx) => {
            L.circleMarker(pt, {
                radius: 5,
                color: '#FFFFFF',
                weight: 2,
                fillColor: '#15803D',
                fillOpacity: 1,
            })
                .bindTooltip(`Titik ${idx + 1}`)
                .addTo(group);
        });

        if (measurePoints.length >= 2) {
            L.polyline(measurePoints, {
                color: '#15803D',
                weight: 3,
                dashArray: '6,4',
            }).addTo(group);
        }
    }, [measurePoints]);

    // Render picker pin & drawn polygon
    useEffect(() => {
        const group = pickGroupRef.current;
        if (!group) return;
        group.clearLayers();

        if (pickLocation) {
            L.marker([pickLocation.lat, pickLocation.lng], {
                icon: L.divIcon({
                    className: '',
                    html: '<div class="smart-pin" style="background:#0B1F3A;">Titik Properti</div>',
                    iconSize: [0, 0],
                    iconAnchor: [42, 12],
                }),
            }).addTo(group);
        }

        if (drawnPoints.length > 0) {
            drawnPoints.forEach((pt) => {
                L.circleMarker(pt, {
                    radius: 4.5,
                    color: '#15803D',
                    fillColor: '#FFFFFF',
                    fillOpacity: 1,
                    weight: 2,
                }).addTo(group);
            });
            if (drawnPoints.length >= 3) {
                L.polygon(drawnPoints, {
                    color: '#15803D',
                    fillColor: '#16A34A',
                    fillOpacity: 0.25,
                    weight: 2,
                }).addTo(group);
            } else if (drawnPoints.length === 2) {
                L.polyline(drawnPoints, { color: '#15803D', weight: 2 }).addTo(group);
            }
        }
    }, [pickLocation, drawnPoints]);

    const totalDistanceM = measurePoints.reduce((acc, pt, idx) => {
        if (idx === 0) return 0;
        const prev = measurePoints[idx - 1];
        return acc + haversineMeters(prev[0], prev[1], pt[0], pt[1]);
    }, 0);

    return (
        <div className="relative rounded border border-slate-200 overflow-hidden bg-slate-100">
            <div ref={containerRef} className={`w-full ${heightClass}`} />

            {showControls && (
                <div className="absolute top-3 right-3 z-20 flex flex-col gap-2 items-end">
                    <div className="bg-white border border-slate-300 rounded p-1 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-500 ml-1" />
                        {(Object.keys(TILE_LAYERS) as BaseLayerKey[]).map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setLayerKey(key)}
                                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                                    layerKey === key
                                        ? 'bg-[#0B1F3A] text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                {TILE_LAYERS[key].label}
                            </button>
                        ))}
                    </div>

                    {enableMeasure && (
                        <div className="bg-white border border-slate-300 rounded p-1 flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setMeasuring((m) => !m)}
                                className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                                    measuring
                                        ? 'bg-[#15803D] text-white'
                                        : 'text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                <Ruler className="w-3.5 h-3.5" />
                                {measuring ? 'Mode Ukur Aktif' : 'Ukur Jarak'}
                            </button>
                            {measurePoints.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setMeasurePoints([])}
                                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                    title="Hapus Pengukuran"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {(measuring || measurePoints.length > 0) && (
                <div className="absolute bottom-3 left-3 z-20 bg-[#0B1F3A] text-white border border-emerald-500 rounded px-3 py-2 text-xs font-medium flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-emerald-400" />
                    {measurePoints.length < 2 ? (
                        <span>Klik minimal 2 titik pada peta untuk mengukur jarak.</span>
                    ) : (
                        <span className="tabular-nums font-bold">
                            Total Jarak: {totalDistanceM >= 1000
                                ? `${(totalDistanceM / 1000).toFixed(2)} km`
                                : `${Math.round(totalDistanceM)} meter`}
                        </span>
                    )}
                </div>
            )}

            {activeFloodLevel !== 'none' && (
                <div className="absolute bottom-3 right-3 z-20 bg-white border border-amber-300 rounded px-3 py-1.5 text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5 text-amber-700" />
                    Overlay Banjir: {activeFloodLevel.toUpperCase()} (SIMULASI DEMO)
                </div>
            )}

            {onPickLocation && (
                <div className="absolute top-3 left-14 z-20 bg-white border border-slate-300 rounded px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                    {drawPolygon
                        ? 'Klik peta untuk menggambar sudut batas tanah'
                        : 'Klik peta untuk menentukan titik koordinat'}
                </div>
            )}
        </div>
    );
}
