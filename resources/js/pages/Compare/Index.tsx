import { Link, router } from '@inertiajs/react';
import { GitCompareArrows, Trash2 } from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import AppLayout from '../../layouts/AppLayout';
import {
    floodBadgeStyle,
    formatIDR,
    primaryImageUrl,
    roadAccessLabel,
} from '../../lib/format';
import type { Property } from '../../types/property';

export default function CompareIndex({ properties }: { properties: Property[] }) {
    const remove = (slug: string) => {
        router.delete(`/bandingkan/${slug}`, { preserveScroll: true });
    };

    const chartData = properties.map((p) => ({
        name: p.title.slice(0, 18),
        banjir: p.risk?.flood_score ?? 0,
        longsor: p.risk?.landslide_score ?? 0,
        elevasi: Number((p.location?.elevation_m ?? 0).toFixed(1)),
        hargaJutaPerSqm: Number(
            (p.price / Math.max(p.land_area, 1) / 1_000_000).toFixed(2),
        ),
    }));

    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <h1 className="text-2xl font-extrabold flex items-center gap-2">
                        <GitCompareArrows className="w-6 h-6 text-emerald-400" />
                        Perbandingan Properti (Maks. 3)
                    </h1>
                    <p className="text-sm text-slate-300 mt-1">
                        Bandingkan harga, harga per m², elevasi, risiko banjir/longsor, akses jalan, dan legalitas berdampingan.
                    </p>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {properties.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded p-12 text-center">
                        <div className="text-base font-bold text-[#0B1F3A]">
                            Belum ada properti yang dipilih untuk dibandingkan
                        </div>
                        <p className="text-sm text-slate-500 mt-1">
                            Klik ikon bandingkan pada kartu properti di Marketplace untuk memilih hingga 3 listing.
                        </p>
                        <Link
                            href="/properti"
                            className="inline-block mt-4 px-4 py-2 bg-[#15803D] text-white text-xs font-bold rounded"
                        >
                            Jelajahi Marketplace
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50">
                                        <th className="p-4 w-48 font-bold text-slate-600 uppercase">Indikator</th>
                                        {properties.map((p) => (
                                            <th key={p.id} className="p-4 align-top">
                                                <img
                                                    src={primaryImageUrl(p)}
                                                    alt={p.title}
                                                    className="w-full h-36 object-cover rounded mb-2 border border-slate-200"
                                                />
                                                <Link
                                                    href={`/properti/${p.slug}`}
                                                    className="text-sm font-extrabold text-[#0B1F3A] hover:text-[#15803D] block"
                                                >
                                                    {p.title}
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => remove(p.slug)}
                                                    className="mt-2 text-[11px] font-bold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3 h-3" /> Hapus
                                                </button>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Harga</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 font-extrabold text-[#0B1F3A] tabular-nums">
                                                {formatIDR(p.price)}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Harga / m² Tanah</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 font-semibold tabular-nums">
                                                {formatIDR(Math.round(p.price / Math.max(p.land_area, 1)))}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Luas Tanah / Bangunan</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 tabular-nums">
                                                LT {p.land_area} m² / LB {p.building_area} m²
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Elevasi (mdpl)</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 font-semibold tabular-nums">
                                                {p.location ? `${p.location.elevation_m.toFixed(1)} mdpl` : '-'}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Skor Risiko Banjir (Demo)</td>
                                        {properties.map((p) => {
                                            const score = p.risk?.flood_score ?? 0;
                                            const st = floodBadgeStyle(score);
                                            return (
                                                <td key={p.id} className="p-3.5">
                                                    <span className={`px-2 py-0.5 rounded font-bold border ${st.bg} ${st.text} ${st.border}`}>
                                                        {score}/100 ({st.label})
                                                    </span>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Risiko Longsor (Demo)</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 tabular-nums">
                                                {p.risk ? `${p.risk.landslide_score}/100 (${p.risk.landslide_category})` : '-'}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Akses Jalan</td>
                                        {properties.map((p) => (
                                            <td key={p.id}>
                                                {roadAccessLabel(p.road_access)} ({p.road_width_m} m)
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Status Legalitas</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5 font-bold text-[#0B1F3A]">
                                                {p.certificate_status}
                                            </td>
                                        ))}
                                    </tr>
                                    <tr>
                                        <td className="p-3.5 font-bold text-slate-600">Mode Data GIS</td>
                                        {properties.map((p) => (
                                            <td key={p.id} className="p-3.5">
                                                {p.risk?.geo_data_mode === 'hybrid_dem' ? (
                                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[10px] uppercase">
                                                        Hybrid DEM Live
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[10px] uppercase">
                                                        Simulasi Demo
                                                    </span>
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white border border-slate-200 rounded p-5">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                                        Perbandingan Skor Risiko Banjir &amp; Longsor
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 text-slate-700 rounded">
                                        0–100
                                    </span>
                                </div>
                                <div className="h-72 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey="banjir" name="Skor Banjir" fill="#0369A1" />
                                            <Bar dataKey="longsor" name="Skor Longsor" fill="#D97706" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded p-5">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-sm font-extrabold text-[#0B1F3A]">
                                        Perbandingan Harga / m² &amp; Elevasi
                                    </h2>
                                    <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-800 rounded">
                                        Fase 2
                                    </span>
                                </div>
                                <div className="h-72 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={chartData}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey="hargaJutaPerSqm" name="Harga/m² (Juta IDR)" fill="#0B1F3A" />
                                            <Bar dataKey="elevasi" name="Elevasi (mdpl)" fill="#15803D" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    );
}
