import { Link, usePage } from '@inertiajs/react';
import { LayoutDashboard, Plus, User as UserIcon } from 'lucide-react';
import PropertyCard from '../../components/PropertyCard';
import AppLayout from '../../layouts/AppLayout';
import type { Property, SharedProps } from '../../types/property';

interface AccountProps {
    favorites: Property[];
    myListings: Property[];
}

export default function AccountIndex({ favorites, myListings }: AccountProps) {
    const user = usePage<SharedProps>().props.auth.user;

    return (
        <AppLayout>
            <div className="bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded bg-[#15803D] flex items-center justify-center">
                            <UserIcon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-extrabold">{user?.name}</h1>
                            <div className="text-xs text-slate-300">
                                {user?.email} • Peran:{' '}
                                <span className="uppercase font-bold text-emerald-300">{user?.role}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        {(user?.role === 'seller' || user?.role === 'admin') && (
                            <Link
                                href="/properti/buat"
                                className="px-4 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center gap-1.5"
                            >
                                <Plus className="w-4 h-4" /> Pasang Iklan
                            </Link>
                        )}
                        {user?.role === 'admin' && (
                            <Link
                                href="/admin"
                                className="px-4 py-2 rounded border border-slate-500 text-white hover:bg-[#1E3A5F] text-xs font-bold flex items-center gap-1.5"
                            >
                                <LayoutDashboard className="w-4 h-4" /> Dashboard Admin
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
                {(user?.role === 'seller' || user?.role === 'admin') && (
                    <section>
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-extrabold text-[#0B1F3A]">
                                Listing Properti Saya ({myListings.length})
                            </h2>
                        </div>
                        {myListings.length === 0 ? (
                            <div className="bg-white border border-slate-200 rounded p-8 text-center text-sm text-slate-500">
                                Anda belum menerbitkan listing properti.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                {myListings.map((p) => (
                                    <PropertyCard key={p.id} property={p} />
                                ))}
                            </div>
                        )}
                    </section>
                )}

                <section>
                    <h2 className="text-lg font-extrabold text-[#0B1F3A] mb-4">
                        Properti Favorit Tersimpan ({favorites.length})
                    </h2>
                    {favorites.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded p-8 text-center text-sm text-slate-500">
                            Belum ada properti yang disimpan ke favorit.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {favorites.map((p) => (
                                <PropertyCard key={p.id} property={p} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
