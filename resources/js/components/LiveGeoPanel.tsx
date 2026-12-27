import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    MapPin,
    Mountain,
    RefreshCw,
    Wind,
} from 'lucide-react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import { amenityCategoryLabel } from '../lib/format';

export interface LiveSourceStatus {
    name: string;
    url: string;
    status: 'live' | 'error';
    message?: string;
    updated_at: string;
}

export interface LiveGeoReport {
    latitude: number;
    longitude: number;
    fetched_at: string;
    elevation: {
        source: LiveSourceStatus;
        property_elevation_m: number;
        surrounding_avg_m: number;
        diff_m: number;
        position_label: string;
        profile: Array<{ distance_m: number; elevation_m: number; label: string }>;
    };
    air_quality: {
        source: LiveSourceStatus;
        us_aqi: number | null;
        pm2_5: number | null;
        pm10: number | null;
        category: string;
        time: string;
    };
    earthquakes: {
        source: LiveSourceStatus;
        latest: {
            tanggal: string;
            jam: string;
            magnitude: string;
            kedalaman: string;
            wilayah: string;
            potensi: string;
            distance_km: number;
        } | null;
        recent: Array<{
            tanggal: string;
            jam: string;
            magnitude: string;
            kedalaman: string;
            wilayah: string;
            distance_km: number;
        }>;
    };
    amenities: {
        source: LiveSourceStatus;
        radius_m: number;
        items: Array<{
            category: string;
            name: string;
            distance_m: number;
            drive_minutes: number;
            latitude: number;
            longitude: number;
        }>;
    };
}

interface LiveGeoPanelProps {
    data: LiveGeoReport | null;
    loading: boolean;
    error: string | null;
    onRefresh: () => void;
    section?: 'all' | 'environment' | 'amenities';
}

function StatusBadge({ status }: { status: LiveSourceStatus }) {
    if (status.status === 'live') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-emerald-700 text-white">
                <CheckCircle2 className="w-3 h-3" /> Live API
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-red-600 text-white">
            <AlertTriangle className="w-3 h-3" /> Gagal Dimuat
        </span>
    );
}

export default function LiveGeoPanel({
    data,
    loading,
    error,
    onRefresh,
    section = 'all',
}: LiveGeoPanelProps) {
    return (
        <div className="bg-white border-2 border-[#15803D] rounded p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#15803D] text-white rounded">
                            Data Publik Live
                        </span>
                        <h3 className="text-sm font-extrabold text-[#0B1F3A]">
                            Observasi Asli (Open-Meteo, BMKG &amp; OpenStreetMap)
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Diambil langsung dari API publik resmi tanpa data dummy. Cache server 15 menit.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={loading}
                    className="px-3 py-1.5 rounded border border-slate-300 hover:border-[#15803D] text-xs font-bold text-[#0B1F3A] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    {loading ? 'Memuat...' : 'Perbarui Live'}
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 rounded p-3 text-xs text-red-800">
                    Gagal menghubungi endpoint data live: {error}
                </div>
            )}

            {loading && !data && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 animate-pulse">
                    <div className="h-24 bg-slate-100 rounded" />
                    <div className="h-24 bg-slate-100 rounded" />
                    <div className="h-24 bg-slate-100 rounded" />
                </div>
            )}

            {data && (section === 'all' || section === 'environment') && (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Elevation Live */}
                        <div className="border border-slate-200 rounded p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                                    <Mountain className="w-3.5 h-3.5 text-[#15803D]" /> Elevasi Asli
                                </span>
                                <StatusBadge status={data.elevation.source} />
                            </div>
                            {data.elevation.source.status === 'live' ? (
                                <>
                                    <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                                        {data.elevation.property_elevation_m.toFixed(1)} mdpl
                                    </div>
                                    <div className="text-[11px] text-slate-600 tabular-nums">
                                        Rata-rata sekitar: {data.elevation.surrounding_avg_m.toFixed(1)} mdpl ({data.elevation.diff_m >= 0 ? '+' : ''}{data.elevation.diff_m.toFixed(1)} m)
                                    </div>
                                    <div className="text-[11px] font-semibold text-emerald-800">
                                        {data.elevation.position_label}
                                    </div>
                                </>
                            ) : (
                                <p className="text-xs text-red-700">{data.elevation.source.message ?? 'Tidak tersedia'}</p>
                            )}
                            <div className="text-[10px] text-slate-400 pt-1">{data.elevation.source.name}</div>
                        </div>

                        {/* Air Quality Live */}
                        <div className="border border-slate-200 rounded p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                                    <Wind className="w-3.5 h-3.5 text-[#0369A1]" /> Kualitas Udara
                                </span>
                                <StatusBadge status={data.air_quality.source} />
                            </div>
                            {data.air_quality.source.status === 'live' && data.air_quality.us_aqi !== null ? (
                                <>
                                    <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                                        AQI {Math.round(data.air_quality.us_aqi)}{' '}
                                        <span className="text-xs font-bold text-slate-600">
                                            ({data.air_quality.category})
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-600 tabular-nums">
                                        PM2.5: {data.air_quality.pm2_5?.toFixed(1) ?? '-'} µg/m³ • PM10: {data.air_quality.pm10?.toFixed(1) ?? '-'} µg/m³
                                    </div>
                                    <div className="text-[11px] text-slate-500">Waktu: {data.air_quality.time}</div>
                                </>
                            ) : (
                                <p className="text-xs text-red-700">{data.air_quality.source.message ?? 'Tidak tersedia'}</p>
                            )}
                            <div className="text-[10px] text-slate-400 pt-1">{data.air_quality.source.name}</div>
                        </div>

                        {/* BMKG Quakes Live */}
                        <div className="border border-slate-200 rounded p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1">
                                    <Activity className="w-3.5 h-3.5 text-amber-600" /> Gempa Terbaru
                                </span>
                                <StatusBadge status={data.earthquakes.source} />
                            </div>
                            {data.earthquakes.source.status === 'live' && data.earthquakes.latest ? (
                                <>
                                    <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                                        M {data.earthquakes.latest.magnitude}{' '}
                                        <span className="text-xs font-semibold text-slate-500">
                                            ({data.earthquakes.latest.kedalaman})
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-700 leading-snug">
                                        {data.earthquakes.latest.wilayah}
                                    </div>
                                    <div className="text-[11px] font-semibold text-amber-800 tabular-nums">
                                        Jarak ke lokasi: ±{data.earthquakes.latest.distance_km} km • {data.earthquakes.latest.tanggal} {data.earthquakes.latest.jam}
                                    </div>
                                </>
                            ) : (
                                <p className="text-xs text-red-700">{data.earthquakes.source.message ?? 'Tidak tersedia'}</p>
                            )}
                            <div className="text-[10px] text-slate-400 pt-1">{data.earthquakes.source.name}</div>
                        </div>
                    </div>

                    {/* Real Elevation Profile Chart */}
                    {data.elevation.source.status === 'live' && data.elevation.profile.length > 0 && (
                        <div className="border border-slate-200 rounded p-4 bg-slate-50">
                            <div className="text-xs font-bold text-[#0B1F3A] mb-2">
                                Profil Elevasi Asli Barat–Timur ±200m (Open-Meteo Copernicus DEM 90m)
                            </div>
                            <div className="h-52 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={data.elevation.profile}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                                        <YAxis tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                                        <Tooltip formatter={(v) => [`${v} mdpl`, 'Elevasi Asli']} />
                                        <Area
                                            type="monotone"
                                            dataKey="elevation_m"
                                            stroke="#15803D"
                                            fill="#BBF7D0"
                                            strokeWidth={2}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Recent Felt Quakes Table */}
                    {data.earthquakes.source.status === 'live' && data.earthquakes.recent.length > 0 && (
                        <div className="overflow-x-auto border border-slate-200 rounded">
                            <div className="bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase text-slate-700 border-b border-slate-200">
                                Gempa Dirasakan Terdekat dari Titik Properti (Resmi BMKG)
                            </div>
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 text-slate-500">
                                        <th className="py-2 px-3">Waktu</th>
                                        <th className="py-2 px-3">Mag</th>
                                        <th className="py-2 px-3">Kedalaman</th>
                                        <th className="py-2 px-3">Wilayah</th>
                                        <th className="py-2 px-3 text-right">Jarak</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {data.earthquakes.recent.slice(0, 5).map((q, i) => (
                                        <tr key={i}>
                                            <td className="py-2 px-3 whitespace-nowrap text-slate-600">{q.tanggal} {q.jam}</td>
                                            <td className="py-2 px-3 font-extrabold text-[#0B1F3A] tabular-nums">M {q.magnitude}</td>
                                            <td className="py-2 px-3 tabular-nums">{q.kedalaman}</td>
                                            <td className="py-2 px-3 text-slate-700">{q.wilayah}</td>
                                            <td className="py-2 px-3 text-right font-bold tabular-nums">{q.distance_km} km</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {data && (section === 'all' || section === 'amenities') && (
                <div className="border border-slate-200 rounded p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B1F3A] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                            Fasilitas Umum Asli Radius {data.amenities.radius_m / 1000} km (OpenStreetMap)
                        </span>
                        <StatusBadge status={data.amenities.source} />
                    </div>
                    {data.amenities.source.status === 'error' ? (
                        <p className="text-xs text-red-700">{data.amenities.source.message ?? 'Overpass API tidak merespons'}</p>
                    ) : data.amenities.items.length === 0 ? (
                        <p className="text-xs text-slate-500">
                            Tidak ditemukan POI bernama pada radius 2 km di basis data OpenStreetMap untuk titik ini.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {data.amenities.items.map((a, idx) => (
                                <div
                                    key={idx}
                                    className="border border-slate-200 rounded px-3 py-2 flex items-center justify-between gap-2 text-xs bg-slate-50"
                                >
                                    <div className="min-w-0">
                                        <div className="text-[10px] font-bold uppercase text-[#15803D]">
                                            {amenityCategoryLabel(a.category)}
                                        </div>
                                        <div className="font-bold text-slate-900 truncate">{a.name}</div>
                                    </div>
                                    <div className="text-right shrink-0 tabular-nums">
                                        <div className="font-extrabold text-[#0B1F3A]">
                                            {a.distance_m >= 1000
                                                ? `${(a.distance_m / 1000).toFixed(2)} km`
                                                : `${a.distance_m} m`}
                                        </div>
                                        <div className="text-[10px] text-slate-500">±{a.drive_minutes} mnt</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
