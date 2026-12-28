import {
    AlertTriangle,
    CheckCircle2,
    Mountain,
    RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

interface OpenTopoReport {
    status: 'live' | 'not_configured' | 'error';
    message?: string;
    dem_type: string;
    resolution: string;
    center_elevation_m: number;
    min_elevation_m: number;
    max_elevation_m: number;
    avg_elevation_m: number;
    relief_m: number;
    slope_deg: number;
    slope_pct: number;
    ncols: number;
    nrows: number;
    grid: number[][];
    ew_profile: Array<{ distance_m: number; elevation_m: number; label: string }>;
    source_name: string;
    fetched_at: string;
}

const DEM_OPTIONS = [
    { value: 'COP30', label: 'COP30 — Copernicus 30m (Rekomendasi)' },
    { value: 'SRTMGL1', label: 'SRTM GL1 — NASA 30m' },
    { value: 'AW3D30', label: 'AW3D30 — ALOS World 3D 30m' },
    { value: 'NASADEM', label: 'NASADEM — 30m' },
    { value: 'COP90', label: 'COP90 — Copernicus 90m' },
];

function elevColor(val: number, min: number, max: number): string {
    const span = Math.max(max - min, 0.1);
    const t = Math.max(0, Math.min(1, (val - min) / span));
    if (t < 0.25) return '#0B1F3A';
    if (t < 0.5) return '#0369A1';
    if (t < 0.72) return '#15803D';
    if (t < 0.88) return '#D97706';
    return '#B91C1C';
}

export default function OpenTopoPanel({ propertySlug }: { propertySlug: string }) {
    const [demType, setDemType] = useState('COP30');
    const [data, setData] = useState<OpenTopoReport | null>(null);
    const [loading, setLoading] = useState(false);

    const fetchDEM = useCallback(
        async (dem: string, refresh = false) => {
            setLoading(true);
            try {
                const url = `/api/properties/${propertySlug}/opentopography?demtype=${dem}${
                    refresh ? '&refresh=1' : ''
                }`;
                const res = await fetch(url, { headers: { Accept: 'application/json' } });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const payload = (await res.json()) as OpenTopoReport;
                setData(payload);
            } catch (err) {
                setData({
                    status: 'error',
                    message: err instanceof Error ? err.message : 'Gagal menghubungi server',
                    dem_type: dem,
                    resolution: dem,
                    center_elevation_m: 0,
                    min_elevation_m: 0,
                    max_elevation_m: 0,
                    avg_elevation_m: 0,
                    relief_m: 0,
                    slope_deg: 0,
                    slope_pct: 0,
                    ncols: 0,
                    nrows: 0,
                    grid: [],
                    ew_profile: [],
                    source_name: 'OpenTopography Global DEM API',
                    fetched_at: new Date().toISOString(),
                });
            } finally {
                setLoading(false);
            }
        },
        [propertySlug],
    );

    useEffect(() => {
        void fetchDEM(demType, false);
    }, [demType, fetchDEM]);

    return (
        <div className="bg-white border-2 border-[#0B1F3A] rounded p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-[#0B1F3A] text-white rounded">
                            OpenTopography DEM
                        </span>
                        <h3 className="text-sm font-extrabold text-[#0B1F3A] flex items-center gap-1.5">
                            <Mountain className="w-4 h-4 text-[#15803D]" />
                            Analisis Elevasi &amp; Kemiringan Resolusi Tinggi (1.2 × 1.2 km)
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Diambil via backend proxy terotorisasi (`OPENTOPOGRAPHY_API_KEY` tetap aman di server). Cache 24 jam.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={demType}
                        onChange={(e) => setDemType(e.target.value)}
                        className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A]"
                    >
                        {DEM_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => void fetchDEM(demType, true)}
                        disabled={loading}
                        className="px-3 py-1.5 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        {loading ? 'Memuat...' : 'Perbarui'}
                    </button>
                </div>
            </div>

            {loading && !data && (
                <div className="h-32 bg-slate-100 rounded animate-pulse" />
            )}

            {data && data.status !== 'live' && (
                <div className="bg-amber-50 border border-amber-200 rounded p-3.5 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                        <div className="font-bold uppercase text-[10px]">
                            {data.status === 'not_configured' ? 'API Key Belum Diatur' : 'Gagal Memuat OpenTopography'}
                        </div>
                        <p className="mt-0.5">{data.message}</p>
                    </div>
                </div>
            )}

            {data && data.status === 'live' && (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-700 text-white font-bold text-[10px] uppercase">
                            <CheckCircle2 className="w-3 h-3" /> Live DEM {data.dem_type} ({data.ncols}×{data.nrows} sel)
                        </span>
                        <span className="text-slate-500">{data.resolution}</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                            <div className="text-[10px] font-bold uppercase text-slate-500">Elevasi Titik Tengah</div>
                            <div className="text-xl font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
                                {data.center_elevation_m.toFixed(1)} mdpl
                            </div>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                            <div className="text-[10px] font-bold uppercase text-slate-500">Rentang (Min–Max)</div>
                            <div className="text-sm font-extrabold text-[#0B1F3A] tabular-nums mt-1">
                                {data.min_elevation_m.toFixed(1)} – {data.max_elevation_m.toFixed(1)} m
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums">
                                Relief lokal: {data.relief_m.toFixed(1)} m
                            </div>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                            <div className="text-[10px] font-bold uppercase text-slate-500">Rata-rata Area</div>
                            <div className="text-xl font-extrabold text-[#15803D] tabular-nums mt-0.5">
                                {data.avg_elevation_m.toFixed(1)} mdpl
                            </div>
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                            <div className="text-[10px] font-bold uppercase text-slate-500">Kemiringan Lereng Asli</div>
                            <div className="text-xl font-extrabold text-[#0B1F3A] tabular-nums mt-0.5">
                                {data.slope_deg.toFixed(1)}°
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums">
                                Gradien: {data.slope_pct.toFixed(1)}%
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* Elevation Matrix Heatmap */}
                        {data.grid.length > 0 && (
                            <div className="lg:col-span-5 border border-slate-200 rounded p-3 bg-slate-50">
                                <div className="text-xs font-bold text-[#0B1F3A] mb-2">
                                    Peta Matriks Elevasi ({data.dem_type})
                                </div>
                                <div
                                    className="grid w-full aspect-square border border-slate-300"
                                    style={{
                                        gridTemplateColumns: `repeat(${data.grid[0].length}, minmax(0, 1fr))`,
                                    }}
                                >
                                    {data.grid.map((row, ri) =>
                                        row.map((val, ci) => (
                                            <div
                                                key={`${ri}-${ci}`}
                                                title={`${val.toFixed(1)} mdpl`}
                                                style={{
                                                    backgroundColor: elevColor(
                                                        val,
                                                        data.min_elevation_m,
                                                        data.max_elevation_m,
                                                    ),
                                                }}
                                            />
                                        )),
                                    )}
                                </div>
                                <div className="flex justify-between text-[10px] font-semibold text-slate-600 mt-1.5 tabular-nums">
                                    <span className="text-[#0B1F3A]">Rendah {data.min_elevation_m.toFixed(0)}m</span>
                                    <span className="text-[#15803D]">Tengah {data.avg_elevation_m.toFixed(0)}m</span>
                                    <span className="text-[#B91C1C]">Tinggi {data.max_elevation_m.toFixed(0)}m</span>
                                </div>
                            </div>
                        )}

                        {/* High-Res Profile Chart */}
                        {data.ew_profile.length > 0 && (
                            <div className="lg:col-span-7 border border-slate-200 rounded p-3 bg-slate-50 flex flex-col">
                                <div className="text-xs font-bold text-[#0B1F3A] mb-2">
                                    Penampang Melintang Barat–Timur ({data.dem_type})
                                </div>
                                <div className="flex-1 min-h-[210px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={data.ew_profile}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                                            <YAxis tick={{ fontSize: 10 }} domain={['auto', 'auto']} />
                                            <Tooltip formatter={(v) => [`${v} mdpl`, 'Elevasi']} />
                                            <Area
                                                type="monotone"
                                                dataKey="elevation_m"
                                                stroke="#0B1F3A"
                                                fill="#CBD5E1"
                                                strokeWidth={2}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
