import { router } from '@inertiajs/react';
import {
    Filter,
    LayoutGrid,
    List,
    Map,
    RotateCcw,
    Search,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import PropertyCard from '../../components/PropertyCard';
import SmartMap from '../../components/SmartMap';
import AppLayout from '../../layouts/AppLayout';
import type { Property } from '../../types/property';

interface Filters {
    q?: string;
    transaction_type?: string;
    property_type?: string;
    province?: string;
    city?: string;
    district?: string;
    subdistrict?: string;
    certificate?: string;
    road_access?: string;
    flood_risk?: string;
    price_min?: number;
    price_max?: number;
    land_min?: number;
    building_min?: number;
    facility_max_m?: number;
    sort?: string;
}

interface IndexProps {
    properties: Property[];
    filters: Filters;
    totalCount: number;
    options: {
        provinces: string[];
        cities: string[];
        districts: string[];
        subdistricts: string[];
    };
}

export default function Index({ properties, filters, totalCount, options }: IndexProps) {
    const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
    const [state, setState] = useState<Record<string, string>>({
        q: filters.q ?? '',
        transaction_type: filters.transaction_type ?? '',
        property_type: filters.property_type ?? '',
        province: filters.province ?? '',
        city: filters.city ?? '',
        district: filters.district ?? '',
        subdistrict: filters.subdistrict ?? '',
        certificate: filters.certificate ?? '',
        road_access: filters.road_access ?? '',
        flood_risk: filters.flood_risk ?? '',
        price_min: filters.price_min ? String(filters.price_min) : '',
        price_max: filters.price_max ? String(filters.price_max) : '',
        land_min: filters.land_min ? String(filters.land_min) : '',
        building_min: filters.building_min ? String(filters.building_min) : '',
        facility_max_m: filters.facility_max_m ? String(filters.facility_max_m) : '',
        sort: filters.sort ?? 'newest',
    });

    const applyFilters = (nextState = state) => {
        const clean: Record<string, string> = {};
        Object.entries(nextState).forEach(([k, v]) => {
            if (v && v.trim() !== '') clean[k] = v.trim();
        });
        router.get('/properti', clean, { preserveState: true });
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters(state);
    };

    const handleReset = () => {
        const empty: Record<string, string> = { sort: 'newest' };
        setState(empty);
        router.get('/properti');
    };

    const setField = (k: string, v: string) => {
        setState((prev) => ({ ...prev, [k]: v }));
    };

    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold">Marketplace Properti</h1>
                        <p className="text-sm text-slate-300 mt-1">
                            Saring berdasarkan lokasi administratif, harga, legalitas, risiko banjir, dan aksesibilitas.
                        </p>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl font-extrabold text-emerald-400 tabular-nums">
                            {totalCount}
                        </div>
                        <div className="text-xs text-slate-300">Properti ditemukan</div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Filter Sidebar */}
                <aside className="lg:col-span-3">
                    <form
                        onSubmit={handleSubmit}
                        className="bg-white border border-slate-200 rounded p-4 space-y-4 sticky top-20"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <span className="text-sm font-bold text-[#0B1F3A] flex items-center gap-1.5">
                                <Filter className="w-4 h-4 text-[#15803D]" />
                                Filter Pencarian
                            </span>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1 cursor-pointer"
                            >
                                <RotateCcw className="w-3 h-3" /> Reset
                            </button>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                Kata Kunci
                            </label>
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                                <input
                                    type="text"
                                    value={state.q ?? ''}
                                    onChange={(e) => setField('q', e.target.value)}
                                    placeholder="Nama, jalan, kawasan..."
                                    className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#15803D]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Transaksi
                                </label>
                                <select
                                    value={state.transaction_type ?? ''}
                                    onChange={(e) => setField('transaction_type', e.target.value)}
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                                >
                                    <option value="">Semua</option>
                                    <option value="jual">Dijual</option>
                                    <option value="sewa">Disewa</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Jenis
                                </label>
                                <select
                                    value={state.property_type ?? ''}
                                    onChange={(e) => setField('property_type', e.target.value)}
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                                >
                                    <option value="">Semua</option>
                                    <option value="rumah">Rumah</option>
                                    <option value="tanah">Tanah</option>
                                    <option value="ruko">Ruko</option>
                                    <option value="apartemen">Apartemen</option>
                                    <option value="villa">Villa</option>
                                    <option value="gudang">Gudang</option>
                                    <option value="bangunan">Bangunan</option>
                                </select>
                            </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3">
                            <div className="text-[11px] font-bold uppercase text-slate-500">
                                Wilayah Administratif
                            </div>
                            <select
                                value={state.province ?? ''}
                                onChange={(e) => setField('province', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Provinsi</option>
                                {options.provinces.map((v) => (
                                    <option key={v} value={v}>{v}</option>
                                ))}
                            </select>
                            <select
                                value={state.city ?? ''}
                                onChange={(e) => setField('city', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Kota / Kabupaten</option>
                                {options.cities.map((v) => (
                                    <option key={v} value={v}>{v}</option>
                                ))}
                            </select>
                            <select
                                value={state.district ?? ''}
                                onChange={(e) => setField('district', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Kecamatan</option>
                                {options.districts.map((v) => (
                                    <option key={v} value={v}>{v}</option>
                                ))}
                            </select>
                            <select
                                value={state.subdistrict ?? ''}
                                onChange={(e) => setField('subdistrict', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Kelurahan</option>
                                {options.subdistricts.map((v) => (
                                    <option key={v} value={v}>{v}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3">
                            <div className="text-[11px] font-bold uppercase text-slate-500">
                                Harga (IDR) &amp; Luas (m²)
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <input
                                    type="number"
                                    value={state.price_min ?? ''}
                                    onChange={(e) => setField('price_min', e.target.value)}
                                    placeholder="Harga min"
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded tabular-nums"
                                />
                                <input
                                    type="number"
                                    value={state.price_max ?? ''}
                                    onChange={(e) => setField('price_max', e.target.value)}
                                    placeholder="Harga max"
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded tabular-nums"
                                />
                                <input
                                    type="number"
                                    value={state.land_min ?? ''}
                                    onChange={(e) => setField('land_min', e.target.value)}
                                    placeholder="Min. LT m²"
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded tabular-nums"
                                />
                                <input
                                    type="number"
                                    value={state.building_min ?? ''}
                                    onChange={(e) => setField('building_min', e.target.value)}
                                    placeholder="Min. LB m²"
                                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded tabular-nums"
                                />
                            </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-3">
                            <div className="text-[11px] font-bold uppercase text-slate-500">
                                Legalitas &amp; Risiko GIS
                            </div>
                            <select
                                value={state.certificate ?? ''}
                                onChange={(e) => setField('certificate', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Sertifikat</option>
                                <option value="SHM">SHM</option>
                                <option value="HGB">HGB</option>
                                <option value="SHSRS">SHSRS</option>
                                <option value="AJB">AJB</option>
                                <option value="Girik">Girik</option>
                                <option value="PPJB">PPJB</option>
                            </select>

                            <select
                                value={state.flood_risk ?? ''}
                                onChange={(e) => setField('flood_risk', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Risiko Banjir</option>
                                <option value="sangat_rendah">Sangat Rendah (0–20)</option>
                                <option value="rendah">Rendah (0–40)</option>
                                <option value="sedang">Sedang (41–60)</option>
                                <option value="tinggi">Tinggi / Sangat Tinggi (61+)</option>
                            </select>

                            <select
                                value={state.road_access ?? ''}
                                onChange={(e) => setField('road_access', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Semua Akses Jalan</option>
                                <option value="jalan_utama">Jalan Utama</option>
                                <option value="jalan_lingkungan">Jalan Lingkungan</option>
                                <option value="gang_mobil">Gang Mobil</option>
                                <option value="gang_motor">Gang Motor</option>
                            </select>

                            <select
                                value={state.facility_max_m ?? ''}
                                onChange={(e) => setField('facility_max_m', e.target.value)}
                                className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
                            >
                                <option value="">Jarak ke Fasilitas Umum</option>
                                <option value="300">≤ 300 meter</option>
                                <option value="500">≤ 500 meter</option>
                                <option value="1000">≤ 1 km</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            className="w-full py-2.5 bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold rounded cursor-pointer transition-colors"
                        >
                            Terapkan Filter
                        </button>
                    </form>
                </aside>

                {/* Results */}
                <div className="lg:col-span-9 space-y-4">
                    <div className="bg-white border border-slate-200 rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-600">Urutkan:</span>
                            <select
                                value={state.sort ?? 'newest'}
                                onChange={(e) => {
                                    const next = { ...state, sort: e.target.value };
                                    setState(next);
                                    applyFilters(next);
                                }}
                                className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white font-medium"
                            >
                                <option value="newest">Terbaru</option>
                                <option value="price_asc">Harga Terendah</option>
                                <option value="price_desc">Harga Tertinggi</option>
                                <option value="land_desc">Luas Tanah Terbesar</option>
                                <option value="flood_asc">Risiko Banjir Terendah</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded border border-slate-200">
                            {[
                                { id: 'grid', label: 'Grid', icon: LayoutGrid },
                                { id: 'list', label: 'List', icon: List },
                                { id: 'map', label: 'Peta', icon: Map },
                            ].map((m) => {
                                const Icon = m.icon;
                                return (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setViewMode(m.id as 'grid' | 'list' | 'map')}
                                        className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                            viewMode === m.id
                                                ? 'bg-[#0B1F3A] text-white'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        {m.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {properties.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded p-12 text-center">
                            <div className="text-base font-bold text-[#0B1F3A]">
                                Tidak ada properti yang sesuai filter
                            </div>
                            <p className="text-sm text-slate-500 mt-1">
                                Coba longgarkan batas harga, risiko banjir, atau reset semua filter.
                            </p>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="mt-4 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-bold rounded cursor-pointer"
                            >
                                Reset Filter
                            </button>
                        </div>
                    ) : viewMode === 'map' ? (
                        <SmartMap properties={properties} heightClass="h-[620px]" defaultLayer="satellite" />
                    ) : viewMode === 'list' ? (
                        <div className="space-y-4">
                            {properties.map((p) => (
                                <PropertyCard key={p.id} property={p} layout="list" />
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {properties.map((p) => (
                                <PropertyCard key={p.id} property={p} layout="grid" />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
