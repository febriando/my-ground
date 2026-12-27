import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, MapPin, Save, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import SmartMap from '../../components/SmartMap';
import AppLayout from '../../layouts/AppLayout';
import type { Property } from '../../types/property';

interface FormProps {
    mode: 'create' | 'edit';
    property?: Property;
}

export default function PropertyForm({ mode, property }: FormProps) {
    const isEdit = mode === 'edit' && !!property;
    const loc = property?.location;

    const [drawPolygon, setDrawPolygon] = useState(false);
    const [drawnPoints, setDrawnPoints] = useState<[number, number][]>([]);

    const form = useForm({
        title: property?.title ?? '',
        description: property?.description ?? '',
        transaction_type: property?.transaction_type ?? 'jual',
        property_type: property?.property_type ?? 'rumah',
        price: property?.price ?? 1250000000,
        price_unit: property?.price_unit ?? 'total',
        land_area: property?.land_area ?? 150,
        building_area: property?.building_area ?? 120,
        bedrooms: property?.bedrooms ?? 3,
        bathrooms: property?.bathrooms ?? 2,
        floors: property?.floors ?? 1,
        carport: property?.carport ?? 1,
        certificate_status: property?.certificate_status ?? 'SHM',
        road_access: property?.road_access ?? 'jalan_lingkungan',
        road_width_m: property?.road_width_m ?? 7,
        facing: property?.facing ?? 'Timur',
        electricity_va: property?.electricity_va ?? 2200,
        water_source: property?.water_source ?? 'PDAM',
        year_built: property?.year_built ?? 2024,
        condition: property?.condition ?? 'terawat',
        video_url: property?.video_url ?? '',
        seller_name: property?.seller_name ?? '',
        seller_phone: property?.seller_phone ?? '',
        image_url: property?.images?.[0]?.url ?? '',
        province: loc?.province ?? 'Sumatera Utara',
        city: loc?.city ?? 'Medan',
        district: loc?.district ?? '',
        subdistrict: loc?.subdistrict ?? '',
        address: loc?.address ?? '',
        latitude: loc?.latitude ?? 3.5897,
        longitude: loc?.longitude ?? 98.6738,
        elevation_m: loc?.elevation_m ?? 25,
        nearest_main_road_m: loc?.nearest_main_road_m ?? 150,
        nearest_river_m: loc?.nearest_river_m ?? 500,
        river_name: loc?.river_name ?? '',
        flood_score: property?.risk?.flood_score ?? 28,
        boundary_geojson: property?.boundary?.polygon_geojson ?? '',
    });

    const handleDrawnPoints = (pts: [number, number][]) => {
        setDrawnPoints(pts);
        if (pts.length >= 3) {
            const ring = [...pts, pts[0]].map(([lat, lng]) => [lng, lat]);
            form.setData(
                'boundary_geojson',
                JSON.stringify({ type: 'Polygon', coordinates: [ring] }),
            );
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (isEdit && property) {
            form.put(`/properti/${property.slug}`);
        } else {
            form.post('/properti');
        }
    };

    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    <Link
                        href="/akun"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white mb-2"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" /> Kembali
                    </Link>
                    <h1 className="text-2xl font-extrabold">
                        {isEdit ? 'Edit Listing Properti' : 'Pasang Iklan Properti Baru'}
                    </h1>
                    <p className="text-xs text-slate-300 mt-1">
                        Tentukan titik koordinat dan opsional batas bidang tanah langsung di peta satelit.
                    </p>
                </div>
            </div>

            <form
                onSubmit={handleSubmit}
                className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"
            >
                <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                    <h2 className="text-sm font-extrabold text-[#0B1F3A] border-b border-slate-100 pb-2">
                        Informasi Utama
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Judul Iklan *</label>
                            <input
                                type="text"
                                required
                                value={form.data.title}
                                onChange={(e) => form.setData('title', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                            {form.errors.title && <p className="text-xs text-red-600 mt-1">{form.errors.title}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Transaksi</label>
                            <select
                                value={form.data.transaction_type}
                                onChange={(e) => form.setData('transaction_type', e.target.value as 'jual' | 'sewa')}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                            >
                                <option value="jual">Dijual</option>
                                <option value="sewa">Disewa</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Properti</label>
                            <select
                                value={form.data.property_type}
                                onChange={(e) => form.setData('property_type', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                            >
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
                            <label className="block text-xs font-bold text-slate-700 mb-1">Harga (IDR) *</label>
                            <input
                                type="number"
                                required
                                value={form.data.price}
                                onChange={(e) => form.setData('price', Number(e.target.value))}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Status Sertifikat</label>
                            <select
                                value={form.data.certificate_status}
                                onChange={(e) => form.setData('certificate_status', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                            >
                                <option value="SHM">SHM</option>
                                <option value="HGB">HGB</option>
                                <option value="SHSRS">SHSRS</option>
                                <option value="AJB">AJB</option>
                                <option value="Girik">Girik</option>
                                <option value="PPJB">PPJB</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Luas Tanah (m²) *</label>
                            <input
                                type="number"
                                required
                                value={form.data.land_area}
                                onChange={(e) => form.setData('land_area', Number(e.target.value))}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Luas Bangunan (m²)</label>
                            <input
                                type="number"
                                value={form.data.building_area}
                                onChange={(e) => form.setData('building_area', Number(e.target.value))}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Deskripsi *</label>
                            <textarea
                                required
                                rows={3}
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">URL Foto Utama (opsional)</label>
                            <input
                                type="url"
                                value={form.data.image_url}
                                onChange={(e) => form.setData('image_url', e.target.value)}
                                placeholder="https://..."
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                    </div>
                </div>

                {/* Location & Interactive Map Picker */}
                <div className="bg-white border border-slate-200 rounded p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <h2 className="text-sm font-extrabold text-[#0B1F3A] flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-[#15803D]" />
                            Lokasi &amp; Batas Tanah pada Peta Satelit
                        </h2>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setDrawPolygon((v) => !v)}
                                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                                    drawPolygon
                                        ? 'bg-[#15803D] text-white'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                            >
                                {drawPolygon ? 'Mode Gambar Batas Aktif' : 'Gambar Batas Polygon'}
                            </button>
                            {drawnPoints.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDrawnPoints([]);
                                        form.setData('boundary_geojson', '');
                                    }}
                                    className="px-2 py-1 rounded border border-red-200 text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                >
                                    <Trash2 className="w-3 h-3" /> Reset Batas
                                </button>
                            )}
                        </div>
                    </div>

                    <SmartMap
                        properties={[]}
                        heightClass="h-[360px]"
                        defaultLayer="satellite"
                        center={[form.data.latitude, form.data.longitude]}
                        zoom={15}
                        enableMeasure={false}
                        pickLocation={{ lat: form.data.latitude, lng: form.data.longitude }}
                        onPickLocation={(lat, lng) => {
                            form.setData((prev) => ({
                                ...prev,
                                latitude: Number(lat.toFixed(6)),
                                longitude: Number(lng.toFixed(6)),
                            }));
                        }}
                        drawPolygon={drawPolygon}
                        drawnPoints={drawnPoints}
                        onDrawnPointsChange={handleDrawnPoints}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Provinsi *</label>
                            <input
                                required
                                value={form.data.province}
                                onChange={(e) => form.setData('province', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Kota / Kab *</label>
                            <input
                                required
                                value={form.data.city}
                                onChange={(e) => form.setData('city', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Kecamatan *</label>
                            <input
                                required
                                value={form.data.district}
                                onChange={(e) => form.setData('district', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Kelurahan *</label>
                            <input
                                required
                                value={form.data.subdistrict}
                                onChange={(e) => form.setData('subdistrict', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Lengkap *</label>
                            <input
                                required
                                value={form.data.address}
                                onChange={(e) => form.setData('address', e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Latitude</label>
                            <input
                                type="number"
                                step="any"
                                value={form.data.latitude}
                                onChange={(e) => form.setData('latitude', Number(e.target.value))}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">Longitude</label>
                            <input
                                type="number"
                                step="any"
                                value={form.data.longitude}
                                onChange={(e) => form.setData('longitude', Number(e.target.value))}
                                className="w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                            />
                        </div>
                    </div>
                </div>

                {/* Seller Info */}
                <div className="bg-white border border-slate-200 rounded p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Nama Penjual *</label>
                        <input
                            required
                            value={form.data.seller_name}
                            onChange={(e) => form.setData('seller_name', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Nomor Telepon / WhatsApp *</label>
                        <input
                            required
                            value={form.data.seller_phone}
                            onChange={(e) => form.setData('seller_phone', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <Link
                        href="/akun"
                        className="px-4 py-2.5 rounded border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                        Batal
                    </Link>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="px-5 py-2.5 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        <Save className="w-4 h-4" />
                        {form.processing ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Terbitkan Listing'}
                    </button>
                </div>
            </form>
        </AppLayout>
    );
}
