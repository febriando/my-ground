import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    BadgeCheck,
    Box,
    CheckCircle2,
    ExternalLink,
    FileCheck,
    GitCompareArrows,
    Heart,
    MapPin,
    MessageCircle,
    Phone,
    Share2,
    ShieldAlert,
    Sparkles,
    Waves,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import BoundaryCalibrator from '../../components/BoundaryCalibrator';
import LiveGeoPanel, { type LiveGeoReport } from '../../components/LiveGeoPanel';
import OpenTopoPanel from '../../components/OpenTopoPanel';
import PropertyCard from '../../components/PropertyCard';
import SmartMap from '../../components/SmartMap';
import SmartMap3D from '../../components/SmartMap3D';
import AppLayout from '../../layouts/AppLayout';
import {
    amenityCategoryLabel,
    FALLBACK_PROPERTY_IMAGE,
    floodBadgeStyle,
    formatIDR,
    googleEarthWebUrl,
    googleStreetViewUrl,
    priceUnitLabel,
    primaryImageUrl,
    propertyTypeLabel,
    roadAccessLabel,
} from '../../lib/format';
import type { Property, SharedProps } from '../../types/property';

const TABS = [
    { id: 'overview', label: '1. Overview' },
    { id: 'galeri', label: '2. Galeri Foto' },
    { id: 'info', label: '3. Informasi Properti' },
    { id: 'map', label: '4. Satellite Map' },
    { id: 'flood', label: '5. Flood Analysis' },
    { id: 'env', label: '6. Environmental Analysis' },
    { id: 'amenities', label: '7. Nearby Facilities' },
    { id: 'price', label: '8. Price Analysis' },
    { id: 'legal', label: '9. Legal Information' },
    { id: 'seller', label: '10. Seller Information' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const FLOOD_LEVELS: Array<'none' | 'ringan' | 'sedang' | 'tinggi' | 'ekstrem'> = [
    'none',
    'ringan',
    'sedang',
    'tinggi',
    'ekstrem',
];

interface ValuationComparable {
    id: number;
    title: string;
    slug: string;
    city: string;
    price: number;
    land_area: number;
    price_per_sqm: number;
    flood_score: number;
    is_demo: boolean;
}

interface ValuationReport {
    scope: string;
    comparable_count: number;
    property_price_sqm: number;
    median_price_sqm: number;
    estimated_min_total: number;
    estimated_mid_total: number;
    estimated_max_total: number;
    deviation_pct: number;
    verdict: string;
    multi_hazard_score: number;
    multi_hazard_label: string;
    comparables: ValuationComparable[];
    is_demo: boolean;
}

interface AIResultPayload {
    mode: 'llm_live' | 'heuristic_local' | string;
    provider_note: string;
    intelligence: {
        summary: string;
        pros: string[];
        cons: string[];
        price_verdict: string;
        multi_hazard_note: string;
    };
    valuation: ValuationReport;
}

interface ShowProps {
    property: Property;
    similar: Property[];
    valuation: ValuationReport;
    aiConfigured: boolean;
}

export default function Show({ property, similar, valuation, aiConfigured }: ShowProps) {
    const { auth, favoriteIds = [], compareIds = [] } = usePage<SharedProps>().props;
    const [tab, setTab] = useState<TabId>('overview');
    const [mapMode, setMapMode] = useState<'2d' | '3d' | 'adjust'>('2d');
    const [floodSlider, setFloodSlider] = useState(2);
    const canAdjust = Boolean(
        auth?.user &&
            (auth.user.role === 'admin' || auth.user.id === property.user_id),
    );
    const [copied, setCopied] = useState(false);
    const [liveGeo, setLiveGeo] = useState<LiveGeoReport | null>(null);
    const [liveLoading, setLiveLoading] = useState(false);
    const [liveError, setLiveError] = useState<string | null>(null);
    const [aiResult, setAiResult] = useState<AIResultPayload | null>(null);
    const [aiLoading, setAiLoading] = useState(false);

    const runAIAnalysis = async () => {
        setAiLoading(true);
        try {
            const res = await fetch(`/api/properties/${property.slug}/ai-analyze`, {
                method: 'POST',
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const payload = (await res.json()) as AIResultPayload;
                setAiResult(payload);
            }
        } finally {
            setAiLoading(false);
        }
    };

    const currentValuation = aiResult?.valuation ?? valuation;

    const fetchLiveGeo = useCallback(
        async (refresh = false) => {
            setLiveLoading(true);
            setLiveError(null);
            try {
                const url = `/api/properties/${property.slug}/live-geo${refresh ? '?refresh=1' : ''}`;
                const res = await fetch(url, { headers: { Accept: 'application/json' } });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const payload = (await res.json()) as LiveGeoReport;
                setLiveGeo(payload);
            } catch (err) {
                setLiveError(err instanceof Error ? err.message : 'Gagal memuat data live');
            } finally {
                setLiveLoading(false);
            }
        },
        [property.slug],
    );

    useEffect(() => {
        void fetchLiveGeo(false);
    }, [fetchLiveGeo]);

    const isFav = favoriteIds.includes(property.id);
    const isCmp = compareIds.includes(property.id);
    const loc = property.location;
    const risk = property.risk;
    const floodStyle = floodBadgeStyle(risk?.flood_score ?? 0);
    const isFacebook = property.source?.source_type === 'facebook';

    const elevProfile = useMemo(() => {
        try {
            return JSON.parse(risk?.elevation_profile_json ?? '[]') as Array<{
                distance_m: number;
                elevation_m: number;
                label: string;
            }>;
        } catch {
            return [];
        }
    }, [risk?.elevation_profile_json]);

    const aiPros = useMemo(() => {
        try {
            return JSON.parse(risk?.ai_pros_json ?? '[]') as string[];
        } catch {
            return [];
        }
    }, [risk?.ai_pros_json]);

    const aiCons = useMemo(() => {
        try {
            return JSON.parse(risk?.ai_cons_json ?? '[]') as string[];
        } catch {
            return [];
        }
    }, [risk?.ai_cons_json]);

    const activeScenarioLevel = FLOOD_LEVELS[floodSlider];
    const activeScenario = property.flood_scenarios?.find(
        (s) => s.level === activeScenarioLevel,
    );

    const pricePerSqm = Math.round(property.price / Math.max(property.land_area, 1));

    const handleShare = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const toggleFavorite = () => {
        if (!auth?.user) {
            router.visit('/masuk');
            return;
        }
        if (isFav) router.delete(`/favorit/${property.slug}`, { preserveScroll: true });
        else router.post(`/favorit/${property.slug}`, {}, { preserveScroll: true });
    };

    const toggleCompare = () => {
        if (isCmp) router.delete(`/bandingkan/${property.slug}`, { preserveScroll: true });
        else router.post(`/bandingkan/${property.slug}`, {}, { preserveScroll: true });
    };

    const waNumber = property.seller_whatsapp || property.seller_phone.replace(/^0/, '62');
    const waText = encodeURIComponent(`Halo ${property.seller_name}, saya tertarik dengan properti: ${property.title} (Smart Property).`);

    return (
        <AppLayout>
            {/* Header Bar */}
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <Link
                        href="/properti"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white mb-3"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Marketplace
                    </Link>

                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="max-w-3xl">
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#15803D] rounded">
                                    {property.transaction_type === 'jual' ? 'Dijual' : 'Disewa'}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#1E3A5F] rounded">
                                    {propertyTypeLabel(property.property_type)}
                                </span>
                                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-white text-[#0B1F3A] rounded">
                                    {property.certificate_status}
                                </span>
                                {property.is_demo && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-300 text-amber-950 rounded">
                                        DATA DEMO
                                    </span>
                                )}
                                {isFacebook && (
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-600 text-white rounded">
                                        Sumber: Facebook
                                    </span>
                                )}
                                {property.verification_status === 'terverifikasi' ? (
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded inline-flex items-center gap-1">
                                        <BadgeCheck className="w-3 h-3" /> Terverifikasi
                                    </span>
                                ) : (
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-600 text-white rounded inline-flex items-center gap-1">
                                        <ShieldAlert className="w-3 h-3" /> Belum Diverifikasi
                                    </span>
                                )}
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-extrabold">{property.title}</h1>
                            {loc && (
                                <p className="text-sm text-slate-300 mt-1.5 flex items-center gap-1.5">
                                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                                    {loc.address} — {loc.subdistrict}, {loc.district}, {loc.city}, {loc.province}
                                </p>
                            )}
                        </div>

                        <div className="text-left sm:text-right">
                            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400 tabular-nums">
                                {formatIDR(property.price)}
                                <span className="text-sm font-semibold text-slate-300">
                                    {priceUnitLabel(property.price_unit, property.transaction_type)}
                                </span>
                            </div>
                            <div className="text-xs text-slate-300 mt-1 tabular-nums">
                                Estimasi {formatIDR(pricePerSqm)} / m² tanah
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 10-Tab Strip */}
            <div className="bg-white border-b border-slate-200 sticky top-16 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto">
                    <div className="flex gap-1 py-2 min-w-max">
                        {TABS.map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                className={`px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                                    tab === t.id
                                        ? 'bg-[#0B1F3A] text-white'
                                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Grid */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-6">
                    {/* Hero Image + Map preview on Overview */}
                    {tab === 'overview' && (
                        <>
                            <div className="bg-white border border-slate-200 rounded overflow-hidden">
                                <img
                                    src={primaryImageUrl(property)}
                                    alt={property.title}
                                    className="w-full h-[360px] object-cover"
                                    onError={(e) => {
                                        e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                                    }}
                                />
                                <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 bg-slate-50">
                                    <div>
                                        <div className="text-[11px] font-bold uppercase text-slate-500">Luas Tanah</div>
                                        <div className="text-base font-extrabold text-[#0B1F3A] tabular-nums">{property.land_area} m²</div>
                                    </div>
                                    <div>
                                        <div className="text-[11px] font-bold uppercase text-slate-500">Luas Bangunan</div>
                                        <div className="text-base font-extrabold text-[#0B1F3A] tabular-nums">{property.building_area} m²</div>
                                    </div>
                                    <div>
                                        <div className="text-[11px] font-bold uppercase text-slate-500">Elevasi</div>
                                        <div className="text-base font-extrabold text-[#0B1F3A] tabular-nums">
                                            {loc ? `${loc.elevation_m.toFixed(1)} mdpl` : '-'}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-[11px] font-bold uppercase text-slate-500">Risiko Banjir</div>
                                        <div className={`text-base font-extrabold tabular-nums ${floodStyle.text}`}>
                                            {risk ? `${risk.flood_score}/100` : '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded p-5">
                                <h2 className="text-base font-extrabold text-[#0B1F3A] mb-2">Deskripsi Properti</h2>
                                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                                    {property.description}
                                </p>
                            </div>

                            {/* AI Property Intelligence Box */}
                            {risk && (
                                <div className="bg-white border-2 border-[#0B1F3A] rounded p-5 space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
                                                <Sparkles className="w-4 h-4 text-[#15803D]" />
                                                Property Intelligence — AI &amp; Multi-Bencana
                                            </h2>
                                            <p className="text-[11px] text-slate-500 mt-0.5">
                                                {aiResult
                                                    ? aiResult.provider_note
                                                    : aiConfigured
                                                      ? 'AI Agent (go.laravel.com/ai) siap dijalankan.'
                                                      : 'Mode Heuristik Lokal aktif (API key LLM belum diisi di .env).'}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span
                                                className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                                                    aiResult?.mode === 'llm_live'
                                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                        : 'bg-amber-100 text-amber-900 border-amber-300'
                                                }`}
                                            >
                                                {aiResult?.mode === 'llm_live'
                                                    ? 'AI LLM LIVE'
                                                    : 'HEURISTIK LOKAL • BUKAN SARAN HUKUM'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => void runAIAnalysis()}
                                                disabled={aiLoading}
                                                className="px-3 py-1 rounded bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                                            >
                                                {aiLoading ? 'Menganalisis...' : 'Analisis Ulang AI'}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                            <div className="text-[10px] font-bold uppercase text-slate-500">
                                                Risiko Multi-Bencana Komposit
                                            </div>
                                            <div className="text-xl font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
                                                {currentValuation.multi_hazard_score}/100{' '}
                                                <span className="text-xs font-bold text-amber-700">
                                                    ({currentValuation.multi_hazard_label})
                                                </span>
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                            <div className="text-[10px] font-bold uppercase text-slate-500">
                                                Estimasi Nilai Pasar Wajar
                                            </div>
                                            <div className="text-sm font-extrabold text-[#15803D] tabular-nums mt-1">
                                                {formatIDR(currentValuation.estimated_min_total, true)} –{' '}
                                                {formatIDR(currentValuation.estimated_max_total, true)}
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                            <div className="text-[10px] font-bold uppercase text-slate-500">
                                                Selisih vs Median Pembanding
                                            </div>
                                            <div className="text-xl font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
                                                {currentValuation.deviation_pct >= 0 ? '+' : ''}
                                                {currentValuation.deviation_pct.toFixed(1)}%
                                            </div>
                                        </div>
                                    </div>

                                    <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded p-3.5 leading-relaxed">
                                        &ldquo;{aiResult?.intelligence.summary ?? risk.ai_summary}&rdquo;
                                    </p>

                                    {aiResult?.intelligence.multi_hazard_note && (
                                        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                                            <strong>Catatan Multi-Bencana:</strong> {aiResult.intelligence.multi_hazard_note}
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-emerald-50 border border-emerald-200 rounded p-3.5">
                                            <div className="text-xs font-bold text-emerald-900 uppercase mb-2 flex items-center gap-1.5">
                                                <CheckCircle2 className="w-4 h-4" /> Kelebihan Lokasi
                                            </div>
                                            <ul className="space-y-1.5 text-xs text-emerald-900">
                                                {(aiResult?.intelligence.pros ?? aiPros).map((item, i) => (
                                                    <li key={i}>• {item}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="bg-amber-50 border border-amber-200 rounded p-3.5">
                                            <div className="text-xs font-bold text-amber-900 uppercase mb-2 flex items-center gap-1.5">
                                                <AlertTriangle className="w-4 h-4" /> Catatan &amp; Pemeriksaan Lanjutan
                                            </div>
                                            <ul className="space-y-1.5 text-xs text-amber-900">
                                                {(aiResult?.intelligence.cons ?? aiCons).map((item, i) => (
                                                    <li key={i}>• {item}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    <div className="text-xs text-slate-600">
                                        <strong>Estimasi Pasar:</strong> {aiResult?.intelligence.price_verdict ?? risk.ai_price_verdict}
                                    </div>
                                </div>
                            )}

                            {/* Embedded Live Public GIS Data */}
                            <LiveGeoPanel
                                data={liveGeo}
                                loading={liveLoading}
                                error={liveError}
                                onRefresh={() => void fetchLiveGeo(true)}
                                section="environment"
                            />

                            {/* Embedded Quick Satellite Map */}
                            <div className="bg-white border border-slate-200 rounded p-5">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-base font-extrabold text-[#0B1F3A]">Lokasi Satelit &amp; Batas Bidang</h2>
                                    <button
                                        type="button"
                                        onClick={() => setTab('map')}
                                        className="text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                                    >
                                        Perbesar &amp; Ukur Jarak →
                                    </button>
                                </div>
                                <SmartMap
                                    properties={[property]}
                                    selectedSlug={property.slug}
                                    heightClass="h-[340px]"
                                    defaultLayer="satellite"
                                    showBoundary={true}
                                    amenities={property.amenities ?? []}
                                />
                            </div>
                        </>
                    )}

                    {/* Tab 2: Galeri */}
                    {tab === 'galeri' && (
                        <div className="bg-white border border-slate-200 rounded p-5">
                            <h2 className="text-base font-extrabold text-[#0B1F3A] mb-4">Galeri Foto Properti</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {(property.images && property.images.length > 0 ? property.images : [{ id: 0, url: FALLBACK_PROPERTY_IMAGE, caption: 'Ilustrasi Demo' }]).map((img) => (
                                    <figure key={img.id} className="border border-slate-200 rounded overflow-hidden">
                                        <img
                                            src={img.url}
                                            alt={img.caption ?? property.title}
                                            className="w-full h-64 object-cover"
                                            onError={(e) => {
                                                e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                                            }}
                                        />
                                        {img.caption && (
                                            <figcaption className="px-3 py-2 text-xs text-slate-600 bg-slate-50 border-t border-slate-200">
                                                {img.caption}
                                            </figcaption>
                                        )}
                                    </figure>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Tab 3: Info Properti */}
                    {tab === 'info' && (
                        <div className="bg-white border border-slate-200 rounded p-5">
                            <h2 className="text-base font-extrabold text-[#0B1F3A] mb-4">Spesifikasi Teknis Properti</h2>
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                                {[
                                    ['Jenis Properti', propertyTypeLabel(property.property_type)],
                                    ['Tipe Transaksi', property.transaction_type === 'jual' ? 'Dijual' : 'Disewa'],
                                    ['Luas Tanah', `${property.land_area} m²`],
                                    ['Luas Bangunan', `${property.building_area} m²`],
                                    ['Kamar Tidur', String(property.bedrooms)],
                                    ['Kamar Mandi', String(property.bathrooms)],
                                    ['Jumlah Lantai', String(property.floors)],
                                    ['Carport / Parkir', `${property.carport} mobil`],
                                    ['Akses Jalan', `${roadAccessLabel(property.road_access)} (${property.road_width_m} m)`],
                                    ['Hadap Bangunan', property.facing ?? '-'],
                                    ['Daya Listrik', property.electricity_va ? `${property.electricity_va} VA` : '-'],
                                    ['Sumber Air', property.water_source ?? '-'],
                                    ['Tahun Bangun', property.year_built ? String(property.year_built) : '-'],
                                    ['Kondisi', property.condition],
                                    ['Koordinat Lat/Lng', loc ? `${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)}` : '-'],
                                    ['Jarak ke Jalan Utama', loc ? `${loc.nearest_main_road_m} meter` : '-'],
                                ].map(([label, value]) => (
                                    <div key={label} className="flex justify-between py-2 border-b border-slate-100">
                                        <dt className="text-slate-500">{label}</dt>
                                        <dd className="font-bold text-slate-900 tabular-nums">{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}

                    {/* Tab 4: Satellite Map */}
                    {tab === 'map' && (
                        <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-base font-extrabold text-[#0B1F3A]">
                                        Peta Satelit, 3D Terrain, Batas Bidang &amp; Kalibrasi
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        {mapMode === 'adjust'
                                            ? 'Seret pin koordinat & sudut batas tanah langsung di atas citra satelit.'
                                            : mapMode === '3d'
                                              ? 'Mode 3D MapLibre: putar kamera, atur pitch & skala elevasi, dan lihat gedung/kontur 3D.'
                                              : 'Gunakan tombol Ukur Jarak untuk mengukur ke jalan utama atau fasilitas umum.'}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="inline-flex bg-slate-100 border border-slate-300 rounded p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setMapMode('2d')}
                                            className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                                                mapMode === '2d'
                                                    ? 'bg-[#0B1F3A] text-white'
                                                    : 'text-slate-700 hover:text-slate-900'
                                            }`}
                                        >
                                            2D Satelit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setMapMode('3d')}
                                            className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${
                                                mapMode === '3d'
                                                    ? 'bg-[#15803D] text-white'
                                                    : 'text-slate-700 hover:text-slate-900'
                                            }`}
                                        >
                                            <Box className="w-3.5 h-3.5" /> 3D Terrain
                                        </button>
                                        {canAdjust && (
                                            <button
                                                type="button"
                                                onClick={() => setMapMode('adjust')}
                                                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                                                    mapMode === 'adjust'
                                                        ? 'bg-amber-600 text-white'
                                                        : 'text-amber-800 hover:bg-amber-50'
                                                }`}
                                            >
                                                Adjust Bidang
                                            </button>
                                        )}
                                    </div>
                                    {loc && (
                                        <>
                                            <a
                                                href={googleEarthWebUrl(loc.latitude, loc.longitude)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3 py-1.5 rounded border border-emerald-300 bg-emerald-50 text-xs font-bold text-[#15803D] hover:bg-emerald-100 flex items-center gap-1.5"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" /> Google Earth
                                            </a>
                                            <a
                                                href={googleStreetViewUrl(loc.latitude, loc.longitude)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-3 py-1.5 rounded border border-slate-300 text-xs font-bold text-[#0B1F3A] hover:bg-slate-50 flex items-center gap-1.5"
                                            >
                                                <ExternalLink className="w-3.5 h-3.5" /> Street View
                                            </a>
                                        </>
                                    )}
                                </div>
                            </div>
                            {mapMode === 'adjust' && canAdjust ? (
                                <BoundaryCalibrator
                                    property={property}
                                    onClose={() => setMapMode('2d')}
                                />
                            ) : mapMode === '3d' ? (
                                <SmartMap3D
                                    properties={[property]}
                                    selectedSlug={property.slug}
                                    heightClass="h-[520px]"
                                    defaultLayer="satellite"
                                    showBoundary={true}
                                    activeFloodLevel={activeScenarioLevel}
                                />
                            ) : (
                                <SmartMap
                                    properties={[property]}
                                    selectedSlug={property.slug}
                                    heightClass="h-[520px]"
                                    defaultLayer="satellite"
                                    showBoundary={true}
                                    activeFloodLevel={activeScenarioLevel}
                                    amenities={property.amenities ?? []}
                                />
                            )}
                            {property.boundary && mapMode !== 'adjust' && (
                                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded p-3 flex flex-wrap items-center justify-between gap-2">
                                    <span>
                                        <strong>Catatan Batas Tanah:</strong> {property.boundary.accuracy_note} (Sumber: {property.boundary.source_name}, ≈{property.boundary.area_sqm_calc.toFixed(0)} m²)
                                    </span>
                                    {!canAdjust && (
                                        <span className="text-[11px] text-slate-400">
                                            Login sebagai penjual/admin untuk mengkalibrasi bidang.
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tab 5: Flood Analysis */}
                    {tab === 'flood' && (
                        <div className="space-y-5">
                            <div className="bg-white border border-slate-200 rounded p-5">
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                    <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
                                        <Waves className="w-4 h-4 text-[#0369A1]" />
                                        Analisis Risiko &amp; Simulasi Banjir
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                        SIMULASI DEMO — BUKAN DATA RESMI BNPB
                                    </span>
                                </div>

                                {risk && (
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                                        <div className={`p-4 rounded border ${floodStyle.bg} ${floodStyle.border}`}>
                                            <div className="text-xs font-bold uppercase text-slate-600">Flood Risk Score</div>
                                            <div className={`text-3xl font-extrabold tabular-nums mt-1 ${floodStyle.text}`}>
                                                {risk.flood_score} <span className="text-sm font-semibold">/ 100</span>
                                            </div>
                                            <div className={`text-xs font-bold mt-1 ${floodStyle.text}`}>
                                                {risk.flood_category}
                                            </div>
                                        </div>
                                        <div className="p-4 rounded border border-slate-200 bg-slate-50">
                                            <div className="text-xs font-bold uppercase text-slate-600">Jarak ke Sungai</div>
                                            <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                                                ±{loc?.nearest_river_m ?? '-'} m
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">
                                                {loc?.river_name ?? 'Aliran air terdekat'}
                                            </div>
                                        </div>
                                        <div className="p-4 rounded border border-slate-200 bg-slate-50">
                                            <div className="text-xs font-bold uppercase text-slate-600">Area Cekungan / Drainase</div>
                                            <div className="text-xl font-extrabold text-[#0B1F3A] mt-1">
                                                {risk.basin_risk ? 'Waspada Cekungan' : 'Relatif Aman'}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">
                                                Kondisi drainase: {risk.drainage_condition} (±{risk.drainage_distance_m} m)
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-slate-50 border border-slate-200 rounded p-4 mb-4">
                                    <div className="flex items-center justify-between text-xs font-bold text-[#0B1F3A] mb-2">
                                        <span>Slider Skenario Banjir</span>
                                        <span className="text-[#15803D]">
                                            {activeScenario ? activeScenario.label : 'Overlay Nonaktif'}
                                        </span>
                                    </div>
                                    <input
                                        type="range"
                                        min={0}
                                        max={4}
                                        step={1}
                                        value={floodSlider}
                                        onChange={(e) => setFloodSlider(Number(e.target.value))}
                                        className="w-full accent-[#0369A1]"
                                    />
                                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mt-1">
                                        <span>Nonaktif</span>
                                        <span>Ringan</span>
                                        <span>Sedang</span>
                                        <span>Tinggi</span>
                                        <span>Ekstrem</span>
                                    </div>
                                    {activeScenario && (
                                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 flex flex-wrap justify-between gap-2">
                                            <span>
                                                Perkiraan kedalaman:{' '}
                                                <strong className="tabular-nums">
                                                    {activeScenario.depth_cm_min}–{activeScenario.depth_cm_max} cm
                                                </strong>
                                            </span>
                                            <span>
                                                Radius terdampak: <strong className="tabular-nums">±{activeScenario.affected_radius_m} m</strong>
                                            </span>
                                            <span className="w-full text-slate-500">{activeScenario.risk_note}</span>
                                        </div>
                                    )}
                                </div>

                                <SmartMap
                                    properties={[property]}
                                    selectedSlug={property.slug}
                                    heightClass="h-[420px]"
                                    defaultLayer="terrain"
                                    showBoundary={true}
                                    activeFloodLevel={activeScenarioLevel}
                                />
                            </div>

                            {/* Historical Floods */}
                            <div className="bg-white border border-slate-200 rounded p-5">
                                <h3 className="text-sm font-extrabold text-[#0B1F3A] mb-3">
                                    Riwayat Kejadian Banjir (SIMULASI DEMO)
                                </h3>
                                {!property.historical_floods || property.historical_floods.length === 0 ? (
                                    <p className="text-xs text-slate-500">Belum ada data historis tercatat.</p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-xs border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase">
                                                    <th className="py-2 px-3">Tahun</th>
                                                    <th className="py-2 px-3">Lokasi</th>
                                                    <th className="py-2 px-3">Dampak</th>
                                                    <th className="py-2 px-3">Sumber</th>
                                                    <th className="py-2 px-3">Catatan</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {property.historical_floods.map((h) => (
                                                    <tr key={h.id}>
                                                        <td className="py-2.5 px-3 font-bold tabular-nums">{h.event_year}</td>
                                                        <td className="py-2.5 px-3">{h.location_note}</td>
                                                        <td className="py-2.5 px-3 uppercase font-bold text-amber-800">{h.impact_level}</td>
                                                        <td className="py-2.5 px-3 text-slate-500">{h.source_name}</td>
                                                        <td className="py-2.5 px-3 text-slate-700">{h.notes}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab 6: Environmental Analysis */}
                    {tab === 'env' && risk && (
                        <div className="space-y-5">
                            <OpenTopoPanel propertySlug={property.slug} />

                            <LiveGeoPanel
                                data={liveGeo}
                                loading={liveLoading}
                                error={liveError}
                                onRefresh={() => void fetchLiveGeo(true)}
                                section="environment"
                            />

                            <div className="bg-white border border-slate-200 rounded p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-base font-extrabold text-[#0B1F3A]">
                                        Ringkasan Pembanding (Data Demo Seeder)
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                        SIMULASI DEMO
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Zona Gempa</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] mt-1">{risk.earthquake_zone}</div>
                                        <div className="text-slate-600 mt-1 tabular-nums">
                                            Skor: {risk.earthquake_score}/100 • Sesar: {risk.nearest_fault_name ?? '-'} ({risk.active_fault_distance_km ?? '-'} km)
                                        </div>
                                    </div>
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Risiko Longsor</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] mt-1">
                                            {risk.landslide_category} ({risk.landslide_score}/100)
                                        </div>
                                        <div className="text-slate-600 mt-1 tabular-nums">
                                            Kemiringan tanah: {loc?.slope_deg.toFixed(1) ?? '-'}°
                                        </div>
                                    </div>
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Ketinggian Tanah</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
                                            {loc?.elevation_m.toFixed(1) ?? '-'} mdpl
                                        </div>
                                        <div className="text-slate-600 mt-1 tabular-nums">
                                            Rata-rata sekitar: {loc?.surrounding_avg_elevation_m.toFixed(1) ?? '-'} mdpl
                                        </div>
                                    </div>
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Kualitas Udara (AQI)</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
                                            {risk.air_quality_index ?? '-'} (Simulasi)
                                        </div>
                                        <div className="text-slate-600 mt-1">Kepadatan bangunan: {risk.building_density}</div>
                                    </div>
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Ruang Terbuka Hijau</div>
                                        <div className="text-sm font-extrabold text-emerald-700 mt-1 tabular-nums">
                                            {risk.green_space_pct.toFixed(0)}%
                                        </div>
                                        <div className="text-slate-600 mt-1">Kebisingan: {risk.noise_level}</div>
                                    </div>
                                    <div className="border border-slate-200 rounded p-4">
                                        <div className="font-bold text-slate-500 uppercase">Drainase Lokal</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] mt-1 uppercase">
                                            {risk.drainage_condition}
                                        </div>
                                        <div className="text-slate-600 mt-1 tabular-nums">
                                            Jarak saluran: ±{risk.drainage_distance_m} m
                                        </div>
                                    </div>
                                </div>

                                {elevProfile.length > 0 && (
                                    <div className="mt-6">
                                        <h3 className="text-xs font-bold uppercase text-slate-600 mb-3">
                                            Profil Kontur Elevasi Sekitar (mdpl) — SIMULASI DEMO
                                        </h3>
                                        <div className="h-64 w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={elevProfile}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                                    <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                                                    <Tooltip />
                                                    <Area
                                                        type="monotone"
                                                        dataKey="elevation_m"
                                                        name="Elevasi (mdpl)"
                                                        stroke="#15803D"
                                                        fill="#DCFCE7"
                                                        strokeWidth={2}
                                                    />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                )}

                                <p className="text-xs text-slate-500 mt-4">
                                    Sumber: {risk.data_source}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Tab 7: Nearby Facilities */}
                    {tab === 'amenities' && (
                        <div className="space-y-5">
                            <LiveGeoPanel
                                data={liveGeo}
                                loading={liveLoading}
                                error={liveError}
                                onRefresh={() => void fetchLiveGeo(true)}
                                section="amenities"
                            />

                            <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-extrabold text-[#0B1F3A]">
                                        Fasilitas Umum (Referensi DATA DEMO)
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 rounded">
                                        DATA DEMO
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {(property.amenities ?? []).map((a) => (
                                        <div
                                            key={a.id}
                                            className="border border-slate-200 rounded p-3 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div>
                                                <div className="text-[10px] font-bold uppercase text-[#15803D]">
                                                    {amenityCategoryLabel(a.category)}
                                                </div>
                                                <div className="font-bold text-slate-900 mt-0.5">{a.name}</div>
                                            </div>
                                            <div className="text-right shrink-0 tabular-nums">
                                                <div className="font-extrabold text-[#0B1F3A]">
                                                    {a.distance_m >= 1000
                                                        ? `${(a.distance_m / 1000).toFixed(1)} km`
                                                        : `${a.distance_m} m`}
                                                </div>
                                                <div className="text-slate-500">±{a.drive_minutes} menit</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tab 8: Price Analysis */}
                    {tab === 'price' && (
                        <div className="space-y-5">
                            <div className="bg-white border-2 border-[#0B1F3A] rounded p-5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h2 className="text-base font-extrabold text-[#0B1F3A]">
                                            Estimasi Harga Pasar Komparatif (Phase 3)
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            {currentValuation.scope} ({currentValuation.comparable_count} listing pembanding)
                                        </p>
                                    </div>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                        BERBASIS DATA LISTING DEMO
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                                    <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                        <div className="text-slate-500 uppercase font-bold text-[10px]">Harga / m² Ini</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                                            {formatIDR(currentValuation.property_price_sqm)}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                        <div className="text-slate-500 uppercase font-bold text-[10px]">Median Pasar / m²</div>
                                        <div className="text-sm font-extrabold text-[#15803D] tabular-nums mt-1">
                                            {formatIDR(currentValuation.median_price_sqm)}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                        <div className="text-slate-500 uppercase font-bold text-[10px]">Rentang Nilai Wajar</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                                            {formatIDR(currentValuation.estimated_min_total, true)} –{' '}
                                            {formatIDR(currentValuation.estimated_max_total, true)}
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 border border-slate-200 rounded p-3">
                                        <div className="text-slate-500 uppercase font-bold text-[10px]">Deviasi Harga</div>
                                        <div className="text-sm font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                                            {currentValuation.deviation_pct >= 0 ? '+' : ''}
                                            {currentValuation.deviation_pct.toFixed(1)}%
                                        </div>
                                    </div>
                                </div>

                                <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3">
                                    <strong>Kesimpulan Valuasi:</strong> {currentValuation.verdict}
                                </div>

                                {currentValuation.comparables.length > 0 && (
                                    <div className="overflow-x-auto border border-slate-200 rounded">
                                        <table className="w-full text-left text-xs border-collapse">
                                            <thead>
                                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                                    <th className="py-2 px-3">Properti Pembanding</th>
                                                    <th className="py-2 px-3">Kota</th>
                                                    <th className="py-2 px-3 text-right">LT</th>
                                                    <th className="py-2 px-3 text-right">Harga/m²</th>
                                                    <th className="py-2 px-3 text-right">Banjir</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {currentValuation.comparables.map((c) => (
                                                    <tr key={c.id}>
                                                        <td className="py-2 px-3">
                                                            <Link
                                                                href={`/properti/${c.slug}`}
                                                                className="font-bold text-[#0B1F3A] hover:text-[#15803D]"
                                                            >
                                                                {c.title}
                                                            </Link>
                                                        </td>
                                                        <td className="py-2 px-3 text-slate-600">{c.city}</td>
                                                        <td className="py-2 px-3 text-right tabular-nums">{c.land_area} m²</td>
                                                        <td className="py-2 px-3 text-right font-bold tabular-nums">
                                                            {formatIDR(c.price_per_sqm)}
                                                        </td>
                                                        <td className="py-2 px-3 text-right tabular-nums">{c.flood_score}/100</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-extrabold text-[#0B1F3A]">
                                        Tren Estimasi Harga Pasar per m²
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 rounded">
                                        DATA DEMO
                                    </span>
                                </div>
                                {property.prices && property.prices.length > 0 ? (
                                    <div className="h-72 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={property.prices}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                                                <YAxis
                                                    tick={{ fontSize: 11 }}
                                                    tickFormatter={(v) => `${(Number(v) / 1_000_000).toFixed(1)}Jt`}
                                                />
                                                <Tooltip
                                                    formatter={(v) => [formatIDR(Number(v)), 'Harga / m²']}
                                                />
                                                <Area
                                                    type="monotone"
                                                    dataKey="price_per_sqm"
                                                    stroke="#0B1F3A"
                                                    fill="#DBEAFE"
                                                    strokeWidth={2}
                                                />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    <p className="text-xs text-slate-500">Belum ada data historis harga.</p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab 9: Legal Information */}
                    {tab === 'legal' && (
                        <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                            <h2 className="text-base font-extrabold text-[#0B1F3A] flex items-center gap-2">
                                <FileCheck className="w-4 h-4 text-[#15803D]" />
                                Informasi Legalitas &amp; Sumber Data
                            </h2>
                            <dl className="divide-y divide-slate-100 text-sm">
                                <div className="py-2.5 flex justify-between">
                                    <dt className="text-slate-500">Status Sertifikat</dt>
                                    <dd className="font-bold text-[#0B1F3A]">{property.certificate_status}</dd>
                                </div>
                                <div className="py-2.5 flex justify-between">
                                    <dt className="text-slate-500">Status Verifikasi Platform</dt>
                                    <dd className="font-bold uppercase text-xs">
                                        {property.verification_status === 'terverifikasi' ? 'Terverifikasi (Demo)' : 'Belum Diverifikasi'}
                                    </dd>
                                </div>
                                <div className="py-2.5 flex justify-between">
                                    <dt className="text-slate-500">Sumber Data</dt>
                                    <dd className="font-bold">{property.source?.name ?? 'Smart Property Input Manual'}</dd>
                                </div>
                                {property.external_url && (
                                    <div className="py-2.5 flex justify-between items-center gap-2">
                                        <dt className="text-slate-500">Link Sumber Asli</dt>
                                        <dd>
                                            <a
                                                href={property.external_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
                                            >
                                                Buka Postingan <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </dd>
                                    </div>
                                )}
                            </dl>
                            <div className="bg-amber-50 border border-amber-200 rounded p-3.5 text-xs text-amber-900">
                                <strong>Penting:</strong> Platform ini tidak menentukan keabsahan hukum tanah secara final. Selalu lakukan pengecekan sertifikat asli di kantor BPN dan konsultasikan dengan PPAT/notaris resmi sebelum transaksi.
                            </div>
                        </div>
                    )}

                    {/* Tab 10: Seller Information */}
                    {tab === 'seller' && (
                        <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                            <h2 className="text-base font-extrabold text-[#0B1F3A]">Informasi Penjual / Pengiklan</h2>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded bg-[#0B1F3A] text-white font-extrabold flex items-center justify-center text-lg">
                                    {property.seller_name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <div className="text-base font-bold text-slate-900">{property.seller_name}</div>
                                    <div className="text-xs text-slate-500">Telepon: {property.seller_phone}</div>
                                    {isFacebook && (
                                        <div className="text-xs font-bold text-blue-700 mt-0.5">
                                            Sumber: Facebook (Belum Diverifikasi)
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sticky Action Panel */}
                <aside className="lg:col-span-4 space-y-4">
                    <div className="bg-white border border-slate-200 rounded p-5 sticky top-32 space-y-3">
                        <div className="text-xs font-bold uppercase text-slate-500">Hubungi Penjual</div>
                        <div className="text-base font-extrabold text-[#0B1F3A]">{property.seller_name}</div>
                        <div className="text-xs text-slate-600">Kontak listing ({property.is_demo ? 'DATA DEMO' : 'Aktif'})</div>

                        <a
                            href={`tel:${property.seller_phone}`}
                            className="w-full py-2.5 rounded bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                            <Phone className="w-4 h-4" /> Hubungi Penjual ({property.seller_phone})
                        </a>

                        <a
                            href={`https://wa.me/${waNumber}?text=${waText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2.5 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                            <MessageCircle className="w-4 h-4" /> WhatsApp Penjual
                        </a>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={toggleFavorite}
                                className={`py-2 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                    isFav
                                        ? 'bg-red-50 border-red-300 text-red-700'
                                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                                {isFav ? 'Tersimpan' : 'Simpan Favorit'}
                            </button>
                            <button
                                type="button"
                                onClick={toggleCompare}
                                className={`py-2 px-3 rounded border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                    isCmp
                                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                        : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <GitCompareArrows className="w-3.5 h-3.5" />
                                {isCmp ? 'Dibandingkan' : 'Bandingkan'}
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={handleShare}
                                className="py-2 px-3 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                                <Share2 className="w-3.5 h-3.5" />
                                {copied ? 'Link Disalin' : 'Bagikan'}
                            </button>
                            <Link
                                href={`/peta?focus=${property.slug}`}
                                className="py-2 px-3 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                                <MapPin className="w-3.5 h-3.5" />
                                Lihat Satelit
                            </Link>
                        </div>

                        <Link
                            href={`/peta?mode=3d&focus=${property.slug}`}
                            className="w-full py-2 px-3 rounded border border-[#15803D] bg-emerald-50 text-[#15803D] hover:bg-[#15803D] hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                            <Box className="w-3.5 h-3.5" />
                            Buka Mode 3D Terrain
                        </Link>

                        <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                            <span>Dilihat</span>
                            <span className="font-bold text-slate-800 tabular-nums">{property.views_count} kali</span>
                        </div>
                    </div>
                </aside>
            </div>

            {/* Similar Properties */}
            {similar.length > 0 && (
                <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
                    <h2 className="text-xl font-extrabold text-[#0B1F3A] mb-4">Properti Serupa Lainnya</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {similar.map((item) => (
                            <PropertyCard key={item.id} property={item} />
                        ))}
                    </div>
                </section>
            )}
        </AppLayout>
    );
}
