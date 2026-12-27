import { Link } from '@inertiajs/react';
import { Heart } from 'lucide-react';
import PropertyCard from '../../components/PropertyCard';
import AppLayout from '../../layouts/AppLayout';
import type { Property } from '../../types/property';

export default function FavoritesIndex({ properties }: { properties: Property[] }) {
    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <h1 className="text-2xl font-extrabold flex items-center gap-2">
                        <Heart className="w-6 h-6 text-emerald-400" />
                        Properti Favorit Saya
                    </h1>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {properties.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded p-12 text-center">
                        <div className="text-base font-bold text-[#0B1F3A]">Belum ada properti favorit</div>
                        <p className="text-sm text-slate-500 mt-1">
                            Simpan properti dari halaman marketplace atau detail untuk memantau lokasinya.
                        </p>
                        <Link
                            href="/properti"
                            className="inline-block mt-4 px-4 py-2 bg-[#15803D] text-white text-xs font-bold rounded"
                        >
                            Cari Properti
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {properties.map((p) => (
                            <PropertyCard key={p.id} property={p} />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
