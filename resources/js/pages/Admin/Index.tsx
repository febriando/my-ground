import { Link, router, useForm } from '@inertiajs/react';
import {
    BadgeCheck,
    CheckCircle2,
    Database,
    Download,
    ExternalLink,
    FileSpreadsheet,
    LayoutDashboard,
    Plus,
    RefreshCw,
    ShieldAlert,
    Trash2,
    Upload,
    Users,
    XCircle,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import SmartMap from '../../components/SmartMap';
import AppLayout from '../../layouts/AppLayout';
import { formatIDR, propertyTypeLabel } from '../../lib/format';
import type { Property, PropertySource, User } from '../../types/property';

interface VerificationLog {
    id: number;
    property_id: number;
    previous_status: string;
    new_status: string;
    notes: string | null;
    created_at: string;
    property?: Property | null;
    admin?: User | null;
}

interface AdminProps {
    properties: Property[];
    users: User[];
    sources: PropertySource[];
    logs: VerificationLog[];
    regionStats: Array<{ city: string; count: number; avg_price: number }>;
    typeStats: Array<{ type: string; count: number }>;
    metaConfigured?: boolean;
    aiConfigured?: boolean;
    stats: {
        total_properties: number;
        active_listings: number;
        pending_count: number;
        facebook_count: number;
        total_users: number;
        total_sellers: number;
    };
}

type AdminTab = 'overview' | 'properties' | 'facebook' | 'csv' | 'users' | 'sources' | 'logs';

export default function AdminIndex({
    properties,
    users,
    sources,
    logs,
    regionStats,
    typeStats,
    metaConfigured = false,
    aiConfigured = false,
    stats,
}: AdminProps) {
    const [tab, setTab] = useState<AdminTab>('overview');

    const fbForm = useForm({
        title: '',
        description: '',
        transaction_type: 'jual',
        property_type: 'rumah',
        price: 1100000000,
        land_area: 120,
        building_area: 90,
        certificate_status: 'SHM',
        seller_name: '',
        seller_phone: '',
        external_url: '',
        image_url: '',
        province: 'Sumatera Utara',
        city: 'Medan',
        district: '',
        subdistrict: '',
        address: '',
        latitude: 3.5897,
        longitude: 98.6738,
    });

    const csvForm = useForm({
        csv_data: '',
    });

    const handleVerify = (slug: string, status: 'terverifikasi' | 'ditolak') => {
        router.post(
            `/admin/verifikasi/${slug}`,
            {
                status,
                notes:
                    status === 'terverifikasi'
                        ? 'Diverifikasi melalui dashboard admin.'
                        : 'Ditolak — memerlukan kelengkapan data/dokumen.',
            },
            { preserveScroll: true },
        );
    };

    const handleDelete = (slug: string, title: string) => {
        if (window.confirm(`Hapus properti "${title}"?`)) {
            router.delete(`/properti/${slug}`, { preserveScroll: true });
        }
    };

    const handleGeoSync = (slug: string) => {
        router.post(`/admin/geo-sync/${slug}`, {}, { preserveScroll: true });
    };

    const submitFacebook = (e: FormEvent) => {
        e.preventDefault();
        fbForm.post('/admin/impor-facebook', {
            onSuccess: () => {
                fbForm.reset();
                setTab('properties');
            },
        });
    };

    const submitCSV = (e: FormEvent) => {
        e.preventDefault();
        csvForm.post('/admin/impor-csv', {
            onSuccess: () => {
                csvForm.reset();
                setTab('properties');
            },
        });
    };

    const tabs: Array<{ id: AdminTab; label: string }> = [
        { id: 'overview', label: 'Statistik & Peta' },
        { id: 'properties', label: `Properti & Verifikasi (${properties.length})` },
        { id: 'facebook', label: 'Input Facebook Manual' },
        { id: 'csv', label: 'Impor CSV' },
        { id: 'users', label: `Pengguna (${users.length})` },
        { id: 'sources', label: `Sumber Data (${sources.length})` },
        { id: 'logs', label: 'Log Verifikasi' },
    ];

    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold flex items-center gap-2">
                            <LayoutDashboard className="w-6 h-6 text-emerald-400" />
                            Dashboard Administrator
                        </h1>
                        <p className="text-xs text-slate-300 mt-1">
                            Kelola listing, verifikasi data, impor Facebook manual legal, CSV, pengguna, dan sumber data GIS.
                        </p>
                    </div>
                    <Link
                        href="/properti/buat"
                        className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                        <Plus className="w-4 h-4" /> Tambah Properti
                    </Link>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                        { label: 'Total Properti', value: stats.total_properties, color: 'text-[#0B1F3A]' },
                        { label: 'Listing Aktif', value: stats.active_listings, color: 'text-[#15803D]' },
                        { label: 'Belum Diverifikasi', value: stats.pending_count, color: 'text-amber-700' },
                        { label: 'Sumber Facebook', value: stats.facebook_count, color: 'text-blue-700' },
                        { label: 'Total Pengguna', value: stats.total_users, color: 'text-[#0B1F3A]' },
                        { label: 'Total Penjual', value: stats.total_sellers, color: 'text-[#15803D]' },
                    ].map((k) => (
                        <div key={k.label} className="bg-white border border-slate-200 rounded p-4">
                            <div className="text-[11px] font-bold uppercase text-slate-500">{k.label}</div>
                            <div className={`text-2xl font-extrabold tabular-nums mt-1 ${k.color}`}>{k.value}</div>
                        </div>
                    ))}
                </div>

                {/* Tab Nav */}
                <div className="bg-white border border-slate-200 rounded p-1.5 flex overflow-x-auto gap-1">
                    {tabs.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setTab(t.id)}
                            className={`px-3 py-2 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                                tab === t.id
                                    ? 'bg-[#0B1F3A] text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Tab: Overview */}
                {tab === 'overview' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white border border-slate-200 rounded p-5">
                                <h2 className="text-sm font-extrabold text-[#0B1F3A] mb-3">
                                    Jumlah Listing per Wilayah
                                </h2>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={regionStats}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                            <XAxis dataKey="city" tick={{ fontSize: 10 }} />
                                            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                                            <Tooltip />
                                            <Bar dataKey="count" name="Jumlah Properti" fill="#0B1F3A" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded p-5">
                                <h2 className="text-sm font-extrabold text-[#0B1F3A] mb-3">
                                    Rata-rata Harga per Wilayah (Miliar IDR)
                                </h2>
                                <div className="h-64">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart
                                            data={regionStats.map((r) => ({
                                                city: r.city,
                                                miliar: Number((r.avg_price / 1_000_000_000).toFixed(2)),
                                            }))}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                                            <XAxis dataKey="city" tick={{ fontSize: 10 }} />
                                            <YAxis tick={{ fontSize: 11 }} />
                                            <Tooltip formatter={(v) => [`Rp ${v} M`, 'Rata-rata']} />
                                            <Bar dataKey="miliar" name="Rata-rata (M)" fill="#15803D" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded p-5">
                            <h2 className="text-sm font-extrabold text-[#0B1F3A] mb-3">
                                Distribusi Jenis Properti
                            </h2>
                            <div className="flex flex-wrap gap-3">
                                {typeStats.map((t) => (
                                    <div key={t.type} className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded text-xs">
                                        <span className="font-bold text-slate-700">{propertyTypeLabel(t.type)}:</span>{' '}
                                        <span className="font-extrabold text-[#0B1F3A] tabular-nums">{t.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded p-5">
                            <h2 className="text-sm font-extrabold text-[#0B1F3A] mb-3">
                                Peta Persebaran Properti Nasional
                            </h2>
                            <SmartMap properties={properties} heightClass="h-[420px]" showBoundary={false} />
                        </div>
                    </div>
                )}

                {/* Tab: Properties */}
                {tab === 'properties' && (
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse min-w-[820px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                    <th className="p-3">Properti</th>
                                    <th className="p-3">Wilayah</th>
                                    <th className="p-3">Harga</th>
                                    <th className="p-3">Sumber</th>
                                    <th className="p-3">Verifikasi</th>
                                    <th className="p-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {properties.map((p) => (
                                    <tr key={p.id}>
                                        <td className="p-3">
                                            <Link href={`/properti/${p.slug}`} className="font-bold text-[#0B1F3A] hover:text-[#15803D]">
                                                {p.title}
                                            </Link>
                                            <div className="text-[11px] text-slate-500">
                                                {propertyTypeLabel(p.property_type)} • {p.certificate_status} • LT {p.land_area} m²
                                            </div>
                                        </td>
                                        <td className="p-3 text-slate-600">
                                            {p.location?.city ?? '-'}
                                        </td>
                                        <td className="p-3 font-bold tabular-nums">{formatIDR(p.price, true)}</td>
                                        <td className="p-3">
                                            {p.source?.source_type === 'facebook' ? (
                                                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 text-[10px] font-bold">
                                                    Sumber: Facebook
                                                </span>
                                            ) : (
                                                <span className="text-slate-600">{p.source?.name ?? 'Manual'}</span>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            {p.verification_status === 'terverifikasi' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                                                    <BadgeCheck className="w-3 h-3" /> Terverifikasi
                                                </span>
                                            ) : p.verification_status === 'ditolak' ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200 text-[10px] font-bold">
                                                    <XCircle className="w-3 h-3" /> Ditolak
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                                    <ShieldAlert className="w-3 h-3" /> Belum Diverifikasi
                                                </span>
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleGeoSync(p.slug)}
                                                    className="px-2 py-1 rounded bg-[#0369A1] hover:bg-sky-800 text-white text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                                    title="Sinkronkan Elevasi DEM, AQI, BMKG & OSM"
                                                >
                                                    <RefreshCw className="w-3 h-3" /> Sync GIS
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleVerify(p.slug, 'terverifikasi')}
                                                    className="px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold cursor-pointer"
                                                    title="Verifikasi"
                                                >
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleVerify(p.slug, 'ditolak')}
                                                    className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
                                                    title="Tolak"
                                                >
                                                    <XCircle className="w-3.5 h-3.5" />
                                                </button>
                                                <Link
                                                    href={`/properti/${p.slug}/edit`}
                                                    className="px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-50 text-[10px] font-bold"
                                                >
                                                    Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(p.slug, p.title)}
                                                    className="px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Tab: Manual Facebook Import */}
                {tab === 'facebook' && (
                    <form onSubmit={submitFacebook} className="bg-white border border-slate-200 rounded p-5 space-y-4">
                        <div className="bg-slate-50 border border-slate-200 rounded p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div>
                                <div className="font-extrabold text-[#0B1F3A]">
                                    Integrasi Resmi Meta Graph API (Phase 3):{' '}
                                    <span className={metaConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                                        {metaConfigured ? 'TOKEN TERKONFIGURASI' : 'BELUM DIKONFIGURASI'}
                                    </span>
                                </div>
                                <div className="text-slate-600 mt-0.5">
                                    AI SDK (<code>go.laravel.com/ai</code>):{' '}
                                    <strong className={aiConfigured ? 'text-emerald-700' : 'text-amber-700'}>
                                        {aiConfigured ? 'LLM Siap' : 'Heuristik Lokal (API Key Kosong)'}
                                    </strong>
                                    {' '}• Atur <code>META_GRAPH_ACCESS_TOKEN</code> &amp; <code>META_PAGE_ID</code> di <code>.env</code> untuk sinkronisasi Page resmi.
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => router.post('/admin/meta-sync', {}, { preserveScroll: true })}
                                className="px-3 py-1.5 rounded bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-bold cursor-pointer"
                            >
                                Sinkronkan Page Resmi
                            </button>
                        </div>

                        <div className="bg-blue-50 border border-blue-200 rounded p-3.5 text-xs text-blue-900">
                            <strong>Facebook Property Importer (Input Manual Legal):</strong> Tidak menggunakan scraping ilegal atau melewati pembatasan akses Meta. Setiap listing otomatis diberi label <strong>Sumber: Facebook</strong>, <strong>Belum Diverifikasi</strong>, dan menyimpan tautan postingan asli. Integrasi Meta Graph API resmi dijadwalkan pada Phase 3 setelah izin API tersedia.
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-700 mb-1">Judul Iklan Facebook *</label>
                                <input required value={fbForm.data.title} onChange={(e) => fbForm.setData('title', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Link Postingan Asli *</label>
                                <input required type="url" placeholder="https://www.facebook.com/..." value={fbForm.data.external_url} onChange={(e) => fbForm.setData('external_url', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Nama Penjual *</label>
                                <input required value={fbForm.data.seller_name} onChange={(e) => fbForm.setData('seller_name', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Kontak / Telepon *</label>
                                <input required value={fbForm.data.seller_phone} onChange={(e) => fbForm.setData('seller_phone', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Harga (IDR) *</label>
                                <input required type="number" value={fbForm.data.price} onChange={(e) => fbForm.setData('price', Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Luas Tanah (m²) *</label>
                                <input required type="number" value={fbForm.data.land_area} onChange={(e) => fbForm.setData('land_area', Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Kota *</label>
                                <input required value={fbForm.data.city} onChange={(e) => fbForm.setData('city', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">Kecamatan *</label>
                                <input required value={fbForm.data.district} onChange={(e) => fbForm.setData('district', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap *</label>
                                <input required value={fbForm.data.address} onChange={(e) => fbForm.setData('address', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">URL Foto (opsional)</label>
                                <input type="url" value={fbForm.data.image_url} onChange={(e) => fbForm.setData('image_url', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                            <div className="sm:col-span-3">
                                <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi *</label>
                                <textarea required rows={3} value={fbForm.data.description} onChange={(e) => fbForm.setData('description', e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={fbForm.processing}
                            className="px-5 py-2.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
                        >
                            {fbForm.processing ? 'Mengimpor...' : 'Simpan sebagai Sumber: Facebook (Belum Diverifikasi)'}
                        </button>
                    </form>
                )}

                {/* Tab: CSV Import */}
                {tab === 'csv' && (
                    <form onSubmit={submitCSV} className="bg-white border border-slate-200 rounded p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-extrabold text-[#0B1F3A] flex items-center gap-2">
                                    <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />
                                    Impor Massal Properti via CSV
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Tempel isi file CSV sesuai template. Seluruh data diimpor dengan status Belum Diverifikasi.
                                </p>
                            </div>
                            <a
                                href="/admin/impor-csv/template"
                                className="px-3 py-2 rounded border border-slate-300 text-xs font-bold text-[#0B1F3A] hover:bg-slate-50 flex items-center gap-1.5"
                            >
                                <Download className="w-3.5 h-3.5" /> Unduh Template CSV
                            </a>
                        </div>

                        <textarea
                            required
                            rows={8}
                            value={csvForm.data.csv_data}
                            onChange={(e) => csvForm.setData('csv_data', e.target.value)}
                            placeholder={`title,transaction_type,property_type,price,land_area,building_area,certificate_status,province,city,district,subdistrict,address,latitude,longitude,seller_name,seller_phone,external_url`}
                            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded"
                        />
                        {csvForm.errors.csv_data && (
                            <p className="text-xs text-red-600">{csvForm.errors.csv_data}</p>
                        )}
                        <button
                            type="submit"
                            disabled={csvForm.processing}
                            className="px-5 py-2.5 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                        >
                            <Upload className="w-4 h-4" />
                            {csvForm.processing ? 'Mengimpor...' : 'Proses Impor CSV'}
                        </button>
                    </form>
                )}

                {/* Tab: Users */}
                {tab === 'users' && (
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <div className="p-4 border-b border-slate-100 text-sm font-extrabold text-[#0B1F3A] flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#15803D]" /> Manajemen Pengguna
                        </div>
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                    <th className="p-3">Nama</th>
                                    <th className="p-3">Email</th>
                                    <th className="p-3">Peran</th>
                                    <th className="p-3">Telepon</th>
                                    <th className="p-3">Agensi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.map((u) => (
                                    <tr key={u.id}>
                                        <td className="p-3 font-bold text-[#0B1F3A]">{u.name}</td>
                                        <td className="p-3">{u.email}</td>
                                        <td className="p-3 uppercase font-bold text-[10px]">{u.role}</td>
                                        <td className="p-3 tabular-nums">{u.phone ?? '-'}</td>
                                        <td className="p-3">{u.agency_name ?? '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Tab: GIS Sources */}
                {tab === 'sources' && (
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <div className="p-4 border-b border-slate-100 text-sm font-extrabold text-[#0B1F3A] flex items-center gap-2">
                            <Database className="w-4 h-4 text-[#15803D]" /> Manajemen Sumber Data Geografis &amp; Listing
                        </div>
                        <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                    <th className="p-3">Sumber</th>
                                    <th className="p-3">Resolusi</th>
                                    <th className="p-3">Pembaruan</th>
                                    <th className="p-3">Keterbatasan</th>
                                    <th className="p-3">Tautan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {sources.map((s) => (
                                    <tr key={s.id}>
                                        <td className="p-3 font-bold text-[#0B1F3A]">{s.name}</td>
                                        <td className="p-3">{s.resolution}</td>
                                        <td className="p-3">{s.updated_at_source}</td>
                                        <td className="p-3 text-slate-600 max-w-sm">{s.limitations}</td>
                                        <td className="p-3">
                                            {s.source_url ? (
                                                <a href={s.source_url} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline inline-flex items-center gap-1">
                                                    Buka <ExternalLink className="w-3 h-3" />
                                                </a>
                                            ) : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Tab: Logs */}
                {tab === 'logs' && (
                    <div className="bg-white border border-slate-200 rounded overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                                    <th className="p-3">Properti</th>
                                    <th className="p-3">Perubahan Status</th>
                                    <th className="p-3">Admin</th>
                                    <th className="p-3">Catatan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {logs.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="p-6 text-center text-slate-500">
                                            Belum ada riwayat log verifikasi.
                                        </td>
                                    </tr>
                                ) : (
                                    logs.map((l) => (
                                        <tr key={l.id}>
                                            <td className="p-3 font-bold text-[#0B1F3A]">{l.property?.title ?? `#${l.property_id}`}</td>
                                            <td className="p-3">
                                                <span className="text-slate-500">{l.previous_status}</span> →{' '}
                                                <span className="font-bold text-[#15803D]">{l.new_status}</span>
                                            </td>
                                            <td className="p-3">{l.admin?.name ?? '-'}</td>
                                            <td className="p-3 text-slate-600">{l.notes ?? '-'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
