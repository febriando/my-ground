import { Link } from '@inertiajs/react';
import {
    Box,
    ExternalLink,
    Map as MapIcon,
    MapPin,
    Waves,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import SmartMap from '../../components/SmartMap';
import SmartMap3D from '../../components/SmartMap3D';
import AppLayout from '../../layouts/AppLayout';
import {
    amenityCategoryLabel,
    floodBadgeStyle,
    formatIDR,
} from '../../lib/format';
import { INARISK_LAYERS, type InaRiskLayerKey } from '../../lib/inarisk';
import type { Property } from '../../types/property';

const FLOOD_LEVELS: Array<'none' | 'ringan' | 'sedang' | 'tinggi' | 'ekstrem'> = [
    'none',
    'ringan',
    'sedang',
    'tinggi',
    'ekstrem',
];

const FLOOD_LABELS: Record<string, string> = {
    none: 'Nonaktif',
    ringan: 'Genangan Ringan',
    sedang: 'Banjir Sedang',
    tinggi: 'Banjir Tinggi',
    ekstrem: 'Skenario Ekstrem',
};

interface MapIndexProps {
    properties: Property[];
    focusSlug?: string;
    filterCity?: string;
    initialMode?: '2d' | '3d';
}

export default function MapIndex({
    properties,
    focusSlug,
    initialMode = '2d',
}: MapIndexProps) {
    const initialSelected = useMemo(() => {
        if (focusSlug) {
            return properties.find((p) => p.slug === focusSlug) ?? properties[0] ?? null;
        }
        return properties[0] ?? null;
    }, [properties, focusSlug]);

    const [mapMode, setMapMode] = useState<'2d' | '3d'>(initialMode);
    const [selected, setSelected] = useState<Property | null>(initialSelected);
    const [showBoundary, setShowBoundary] = useState(true);
    const [showAmenities, setShowAmenities] = useState(true);
    const [floodIdx, setFloodIdx] = useState(0);
    const [inaRiskLayer, setInaRiskLayer] = useState<InaRiskLayerKey>('none');
    const [cityFilter, setCityFilter] = useState('');

    const cities = useMemo(() => {
        const set = new Set<string>();
        properties.forEach((p) => {
            if (p.location?.city) set.add(p.location.city);
        });
        return Array.from(set).sort();
    }, [properties]);

    const visibleProperties = useMemo(() => {
        if (!cityFilter) return properties;
        return properties.filter((p) => p.location?.city === cityFilter);
    }, [properties, cityFilter]);

    const activeFloodLevel = FLOOD_LEVELS[floodIdx];
    const activeAmenities = showAmenities && selected?.amenities ? selected.amenities : [];

    return (
        <AppLayout fullWidth>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-base font-extrabold flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-400" />
                        Explorer Peta Satelit &amp; GIS Interaktif
                    </h1>
                    <p className="text-[11px] text-slate-300">
                        Layer Satelit (Esri), OSM, Topografi • Ukur Jarak • Batas Bidang • Simulasi Banjir (SIMULASI DEMO)
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex bg-[#102A43] border border-slate-600 rounded p-0.5">
                        <button
                            type="button"
                            onClick={() => setMapMode('2d')}
                            className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                mapMode === '2d'
                                    ? 'bg-white text-[#0B1F3A]'
                                    : 'text-slate-200 hover:text-white'
                            }`}
                        >
                            <MapIcon className="w-3.5 h-3.5" />
                            2D Satelit
                        </button>
                        <button
                            type="button"
                            onClick={() => setMapMode('3d')}
                            className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                                mapMode === '3d'
                                    ? 'bg-[#15803D] text-white'
                                    : 'text-slate-200 hover:text-white'
                            }`}
                        >
                            <Box className="w-3.5 h-3.5" />
                            3D Terrain
                        </button>
                    </div>

                    <select
                        value={cityFilter}
                        onChange={(e) => setCityFilter(e.target.value)}
                        className="px-2.5 py-1.5 rounded bg-[#102A43] border border-slate-600 text-xs text-white"
                    >
                        <option value="">Semua Wilayah ({properties.length})</option>
                        {cities.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>

                    <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={showBoundary}
                            onChange={(e) => setShowBoundary(e.target.checked)}
                            className="accent-emerald-500"
                        />
                        Batas Tanah
                    </label>

                    <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={showAmenities}
                            onChange={(e) => setShowAmenities(e.target.checked)}
                            className="accent-emerald-500"
                        />
                        Fasilitas Umum
                    </label>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-145px)]">
                {/* Sidebar List + Flood Slider */}
                <div className="lg:col-span-4 xl:col-span-3 bg-white border-r border-slate-200 flex flex-col max-h-[calc(100vh-145px)]">
                    <div className="p-3.5 border-b border-slate-200 bg-slate-50 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#0B1F3A]">
                            <span>Layer Resmi InaRISK BNPB</span>
                            <span className="px-1.5 py-0.5 text-[9px] rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                PEMERINTAH
                            </span>
                        </div>
                        <select
                            value={inaRiskLayer}
                            onChange={(e) => setInaRiskLayer(e.target.value as InaRiskLayerKey)}
                            className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white font-medium"
                        >
                            <option value="none">Nonaktif</option>
                            {INARISK_LAYERS.map((l) => (
                                <option key={l.key} value={l.key}>
                                    {l.label}
                                </option>
                            ))}
                        </select>
                        {inaRiskLayer !== 'none' && (
                            <p className="text-[10px] text-slate-500">
                                Sumber: <span className="font-semibold">gis.bnpb.go.id</span> (ArcGIS ImageServer). Memerlukan koneksi ke server BNPB.
                            </p>
                        )}
                        <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-600">
                            <span>Data DEM Mentah (GeoTIFF):</span>
                            <a
                                href="https://portal.opentopography.org/datasets"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-[#15803D] hover:underline inline-flex items-center gap-0.5"
                            >
                                OpenTopography <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                        </div>
                    </div>

                    <div className="p-3.5 border-b border-slate-200 bg-slate-50">
                        <div className="flex items-center justify-between text-xs font-bold text-[#0B1F3A] mb-1.5">
                            <span className="flex items-center gap-1.5">
                                <Waves className="w-3.5 h-3.5 text-amber-600" />
                                Simulasi Banjir
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-100 text-amber-900 border border-amber-300">
                                SIMULASI DEMO
                            </span>
                        </div>
                        <input
                            type="range"
                            min={0}
                            max={4}
                            step={1}
                            value={floodIdx}
                            onChange={(e) => setFloodIdx(Number(e.target.value))}
                            className="w-full accent-[#15803D]"
                        />
                        <div className="flex justify-between text-[10px] font-semibold text-slate-600 mt-1">
                            <span>Off</span>
                            <span>Ringan</span>
                            <span>Sedang</span>
                            <span>Tinggi</span>
                            <span>Ekstrem</span>
                        </div>
                        <div className="text-[11px] font-bold text-[#0B1F3A] mt-1.5">
                            Skenario aktif: {FLOOD_LABELS[activeFloodLevel]}
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                        {visibleProperties.map((p) => {
                            const isSel = selected?.id === p.id;
                            const score = p.risk?.flood_score ?? 0;
                            const fs = floodBadgeStyle(score);
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setSelected(p)}
                                    className={`w-full text-left p-3.5 cursor-pointer transition-colors ${
                                        isSel
                                            ? 'bg-emerald-50 border-l-4 border-[#15803D]'
                                            : 'hover:bg-slate-50 border-l-4 border-transparent'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-extrabold text-[#0B1F3A] tabular-nums">
                                            {formatIDR(p.price, true)}
                                        </span>
                                        <span
                                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${fs.bg} ${fs.text} ${fs.border}`}
                                        >
                                            Banjir {score}/100
                                        </span>
                                    </div>
                                    <div className="text-xs font-bold text-slate-900 mt-1 line-clamp-1">
                                        {p.title}
                                    </div>
                                    {p.location && (
                                        <div className="text-[11px] text-slate-500 mt-0.5">
                                            {p.location.district}, {p.location.city} • {p.location.elevation_m.toFixed(1)} mdpl
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Main Map Area + Selected Detail Strip */}
                <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
                    <div className="p-3 flex-1 bg-slate-100">
                        {mapMode === '3d' ? (
                            <SmartMap3D
                                properties={visibleProperties}
                                selectedSlug={selected?.slug}
                                heightClass="h-[560px] lg:h-[calc(100vh-300px)]"
                                defaultLayer="satellite"
                                showBoundary={showBoundary}
                                activeFloodLevel={activeFloodLevel}
                                inaRiskLayer={inaRiskLayer}
                                onSelectProperty={(p) => setSelected(p)}
                            />
                        ) : (
                            <SmartMap
                                properties={visibleProperties}
                                selectedSlug={selected?.slug}
                                heightClass="h-[560px] lg:h-[calc(100vh-300px)]"
                                defaultLayer="satellite"
                                showBoundary={showBoundary}
                                activeFloodLevel={activeFloodLevel}
                                inaRiskLayer={inaRiskLayer}
                                amenities={activeAmenities}
                                onSelectProperty={(p) => setSelected(p)}
                            />
                        )}
                    </div>

                    {selected && selected.location && (
                        <div className="bg-white border-t border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-extrabold text-[#0B1F3A]">
                                        {selected.title}
                                    </span>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 rounded">
                                        DATA DEMO
                                    </span>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-800 rounded">
                                        {selected.certificate_status}
                                    </span>
                                </div>
                                <div className="text-xs text-slate-600 mt-1">
                                    {selected.location.address} • Koordinat:{' '}
                                    <code className="text-[11px] bg-slate-100 px-1 rounded tabular-nums">
                                        {selected.location.latitude.toFixed(5)}, {selected.location.longitude.toFixed(5)}
                                    </code>
                                    {selected.amenities && selected.amenities.length > 0 && (
                                        <span className="ml-2 text-slate-500">
                                            • {selected.amenities.length} POI ({amenityCategoryLabel(selected.amenities[0].category)} terdekat {selected.amenities[0].distance_m} m)
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <a
                                    href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${selected.location.latitude},${selected.location.longitude}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-2 rounded border border-slate-300 hover:border-[#0B1F3A] text-xs font-bold text-slate-800 flex items-center gap-1.5"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    Street View
                                </a>
                                <Link
                                    href={`/properti/${selected.slug}`}
                                    className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold"
                                >
                                    Lihat Analisis Lengkap
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
