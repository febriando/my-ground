import { Link, router } from '@inertiajs/react';
import {
    Activity,
    ArrowRight,
    Compass,
    Database,
    Globe2,
    Landmark,
    MapPin,
    Mountain,
    Route,
    Search,
    TrendingUp,
    Waves,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import PropertyCard from '../components/PropertyCard';
import SmartMap from '../components/SmartMap';
import AppLayout from '../layouts/AppLayout';
import type { Property, PropertySource } from '../types/property';

interface HomeProps {
    featured: Property[];
    mapItems: Property[];
    sources: PropertySource[];
    stats: {
        total_properties: number;
        total_cities: number;
        verified_count: number;
        gis_sources: number;
    };
}

export default function Home({ featured, mapItems, sources, stats }: HomeProps) {
    const [q, setQ] = useState('');
    const [transactionType, setTransactionType] = useState('');
    const [propertyType, setPropertyType] = useState('');
    const [priceMin, setPriceMin] = useState('');
    const [priceMax, setPriceMax] = useState('');
    const [landMin, setLandMin] = useState('');
    const [buildingMin, setBuildingMin] = useState('');

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        const params: Record<string, string> = {};
        if (q.trim()) params.q = q.trim();
        if (transactionType) params.transaction_type = transactionType;
        if (propertyType) params.property_type = propertyType;
        if (priceMin) params.price_min = priceMin;
        if (priceMax) params.price_max = priceMax;
        if (landMin) params.land_min = landMin;
        if (buildingMin) params.building_min = buildingMin;
        router.get('/properti', params);
    };

    const analyses = [
        {
            icon: Waves,
            title: 'Analisis Risiko Banjir',
            desc: 'Skor risiko 0–100, simulasi kedalaman genangan bertingkat, jarak ke sungai, serta catatan historis dengan label transparansi sumber.',
        },
        {
            icon: Mountain,
            title: 'Analisis Ketinggian Tanah',
            desc: 'Visualisasi elevasi mdpl, perbandingan terhadap kontur lingkungan sekitar, serta deteksi awal potensi area cekungan.',
        },
        {
            icon: Route,
            title: 'Analisis Akses Jalan',
            desc: 'Kategori akses jalan (utama, lingkungan, gang mobil), estimasi lebar jalan, serta jarak ke koridor arteri terdekat.',
        },
        {
            icon: Landmark,
            title: 'Analisis Fasilitas Umum',
            desc: 'Pemetaan sekolah, rumah sakit, pasar, mall, SPBU, tempat ibadah, stasiun, dan terminal di sekitar bidang properti.',
        },
        {
            icon: TrendingUp,
            title: 'Potensi Perkembangan Wilayah',
            desc: 'Ringkasan historis harga per m² dan sinyal intelijen properti berbasis AI untuk mendukung keputusan pembelian terukur.',
        },
    ];

    return (
        <AppLayout>
            {/* Hero Section */}
            <section className="relative bg-[#0B1F3A] text-white border-b border-slate-800">
                <div
                    className="absolute inset-0 opacity-20 bg-cover bg-center"
                    style={{
                        backgroundImage:
                            "url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1600&q=80')",
                    }}
                />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
                    <div className="max-w-3xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#102A43] border border-emerald-500/40 text-emerald-300 text-xs font-semibold mb-5">
                            <Globe2 className="w-3.5 h-3.5" />
                            Smart Property • Platform Properti AI &amp; GIS Indonesia
                        </div>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                            Temukan Properti Impian dengan Informasi yang Lebih Akurat.
                        </h1>
                        <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                            Cari rumah dan tanah, lihat langsung lokasinya melalui peta satelit, serta analisis risiko lingkungan sebelum membeli.
                        </p>
                    </div>

                    {/* Multi-filter Search Card */}
                    <form
                        onSubmit={handleSearch}
                        className="mt-8 bg-white text-slate-900 rounded border border-slate-200 p-4 sm:p-5"
                    >
                        <div className="flex flex-wrap items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                            {[
                                { value: '', label: 'Semua Transaksi' },
                                { value: 'jual', label: 'Beli / Dijual' },
                                { value: 'sewa', label: 'Sewa' },
                            ].map((tab) => (
                                <button
                                    key={tab.value}
                                    type="button"
                                    onClick={() => setTransactionType(tab.value)}
                                    className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                                        transactionType === tab.value
                                            ? 'bg-[#0B1F3A] text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div className="lg:col-span-2">
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Lokasi / Kata Kunci
                                </label>
                                <div className="relative">
                                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                                    <input
                                        type="text"
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Medan, Deli Serdang, Jakarta, Bandung, Bali..."
                                        className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Jenis Properti
                                </label>
                                <select
                                    value={propertyType}
                                    onChange={(e) => setPropertyType(e.target.value)}
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-[#15803D]"
                                >
                                    <option value="">Semua Jenis</option>
                                    <option value="rumah">Rumah</option>
                                    <option value="tanah">Tanah</option>
                                    <option value="ruko">Ruko</option>
                                    <option value="apartemen">Apartemen</option>
                                    <option value="villa">Villa</option>
                                    <option value="gudang">Gudang</option>
                                    <option value="bangunan">Bangunan Lainnya</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Harga Minimum (IDR)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={priceMin}
                                    onChange={(e) => setPriceMin(e.target.value)}
                                    placeholder="Contoh: 500000000"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Harga Maksimum (IDR)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={priceMax}
                                    onChange={(e) => setPriceMax(e.target.value)}
                                    placeholder="Contoh: 5000000000"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Min. Luas Tanah (m²)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={landMin}
                                    onChange={(e) => setLandMin(e.target.value)}
                                    placeholder="Contoh: 120"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Min. Luas Bangunan (m²)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={buildingMin}
                                    onChange={(e) => setBuildingMin(e.target.value)}
                                    placeholder="Contoh: 90"
                                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                                />
                            </div>

                            <div className="flex items-end">
                                <button
                                    type="submit"
                                    className="w-full py-2.5 px-4 bg-[#15803D] hover:bg-[#166534] text-white text-sm font-bold rounded flex items-center justify-center gap-2 cursor-pointer transition-colors"
                                >
                                    <Search className="w-4 h-4" />
                                    Cari Properti
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Compact KPI Bar */}
                    <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                            { label: 'Total Properti Demo', value: stats.total_properties },
                            { label: 'Kota / Wilayah', value: stats.total_cities },
                            { label: 'Listing Terverifikasi', value: stats.verified_count },
                            { label: 'Sumber Data GIS', value: stats.gis_sources },
                        ].map((item) => (
                            <div
                                key={item.label}
                                className="bg-[#102A43] border border-slate-700 rounded px-4 py-3"
                            >
                                <div className="text-2xl font-extrabold text-white tabular-nums">
                                    {item.value}
                                </div>
                                <div className="text-xs text-slate-300 mt-0.5">{item.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Featured Properties */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                    <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                            Pilihan Kurasi
                        </div>
                        <h2 className="text-2xl font-extrabold text-[#0B1F3A] mt-1">
                            Properti Unggulan
                        </h2>
                        <p className="text-sm text-slate-600 mt-1">
                            Dilengkapi titik koordinat satelit, status sertifikat, dan skor simulasi risiko banjir.
                        </p>
                    </div>
                    <Link
                        href="/properti"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B1F3A] hover:text-[#15803D]"
                    >
                        Lihat Semua Properti
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                {featured.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded p-10 text-center text-sm text-slate-500">
                        Belum ada properti unggulan tersedia.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {featured.map((property) => (
                            <PropertyCard key={property.id} property={property} />
                        ))}
                    </div>
                )}
            </section>

            {/* Interactive Satellite Map Preview */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
                <div className="bg-white border border-slate-200 rounded p-5 sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                        <div>
                            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                                <Compass className="w-4 h-4" />
                                Eksplorasi Geospasial
                            </div>
                            <h2 className="text-2xl font-extrabold text-[#0B1F3A] mt-1">
                                Pratinjau Peta Satelit Interaktif
                            </h2>
                            <p className="text-sm text-slate-600 mt-1">
                                Ganti mode Satelit, Peta Jalan, atau Topografi. Klik pin untuk harga, elevasi, risiko banjir, dan Street View.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href="/peta?mode=3d"
                                className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                                Buka Mode 3D Terrain
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                            <Link
                                href="/peta"
                                className="px-4 py-2 rounded bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                                Buka Peta Layar Penuh
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>

                    <SmartMap
                        properties={mapItems}
                        heightClass="h-[460px]"
                        defaultLayer="satellite"
                        showBoundary={false}
                    />

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
                        <span>Warna Pin = Skor Risiko Banjir (SIMULASI DEMO):</span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-[#15803D]" /> 0–20 Sangat Rendah
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-[#0369A1]" /> 21–40 Rendah
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-[#B45309]" /> 41–60 Sedang
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-[#C2410C]" /> 61–80 Tinggi
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-sm bg-[#B91C1C]" /> 81–100 Sangat Tinggi
                        </span>
                    </div>
                </div>
            </section>

            {/* Smart Analysis Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                    <Activity className="w-4 h-4" />
                    Smart Analysis
                </div>
                <h2 className="text-2xl font-extrabold text-[#0B1F3A] mt-1">
                    Analisis Lingkungan &amp; Lokasi Berbasis GIS
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    Setiap listing dievaluasi secara transparan dengan indikator geografis agar Anda memahami kondisi lapangan sebelum survei maupun transaksi.
                </p>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {analyses.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.title}
                                className="bg-white border border-slate-200 rounded p-5 flex flex-col gap-3"
                            >
                                <div className="w-10 h-10 rounded bg-[#0B1F3A] text-emerald-400 flex items-center justify-center">
                                    <Icon className="w-5 h-5" />
                                </div>
                                <h3 className="text-sm font-bold text-[#0B1F3A]">
                                    {item.title}
                                </h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    {item.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* GIS Sources Matrix */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
                <div className="bg-white border border-slate-200 rounded p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                        <Database className="w-4 h-4" />
                        Transparansi Sumber Data
                    </div>
                    <h2 className="text-xl font-extrabold text-[#0B1F3A] mt-1 mb-4">
                        Arsitektur Sumber Data Geografis &amp; Listing
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-y border-slate-200 text-slate-600 uppercase">
                                    <th className="py-2.5 px-3 font-bold">Sumber</th>
                                    <th className="py-2.5 px-3 font-bold">Resolusi</th>
                                    <th className="py-2.5 px-3 font-bold">Cakupan</th>
                                    <th className="py-2.5 px-3 font-bold">Akurasi</th>
                                    <th className="py-2.5 px-3 font-bold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {sources.map((src) => (
                                    <tr key={src.id}>
                                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                                            {src.name}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-600">{src.resolution}</td>
                                        <td className="py-2.5 px-3 text-slate-600">{src.coverage_area}</td>
                                        <td className="py-2.5 px-3 text-slate-600">{src.accuracy_level}</td>
                                        <td className="py-2.5 px-3">
                                            <span
                                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                    src.api_status === 'planned'
                                                        ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                                        : src.api_status === 'manual_only'
                                                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                                                }`}
                                            >
                                                {src.api_status === 'planned'
                                                    ? 'Phase 2/3'
                                                    : src.api_status === 'manual_only'
                                                      ? 'Manual Legal'
                                                      : 'Aktif (Demo)'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
