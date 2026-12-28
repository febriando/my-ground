import { Link, router, usePage } from '@inertiajs/react';
import {
    Building2,
    GitCompareArrows,
    Heart,
    LayoutDashboard,
    LogOut,
    Map,
    Menu,
    Plus,
    Search,
    ShieldCheck,
    User as UserIcon,
    X,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import type { SharedProps } from '../types/property';

interface AppLayoutProps {
    children: ReactNode;
    title?: string;
    fullWidth?: boolean;
}

export default function AppLayout({
    children,
    fullWidth = false,
}: AppLayoutProps) {
    const page = usePage<SharedProps>();
    const { auth, compareIds = [], favoriteIds = [] } = page.props;
    const flash = (page as { flash?: { toast?: unknown } }).flash;
    const toastMsg = typeof flash?.toast === 'string' ? flash.toast : null;
    const [dismissedToast, setDismissedToast] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (toastMsg) {
            setDismissedToast(null);
            const t = setTimeout(() => setDismissedToast(toastMsg), 4500);
            return () => clearTimeout(t);
        }
    }, [toastMsg]);

    const user = auth?.user;
    const visibleToast = toastMsg && toastMsg !== dismissedToast ? toastMsg : null;

    const handleLogout = () => {
        router.post('/keluar');
    };

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
            <header className="sticky top-0 z-40 bg-[#0B1F3A] text-white border-b border-slate-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
                    <Link href="/" className="flex items-center gap-2.5 shrink-0">
                        <div className="w-9 h-9 rounded bg-[#15803D] flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div className="leading-tight">
                            <div className="text-sm font-extrabold tracking-wide text-white">
                                SMART PROPERTY
                            </div>
                            <div className="text-[10px] font-medium text-emerald-300 tracking-wider uppercase">
                                AI &amp; GIS Marketplace
                            </div>
                        </div>
                    </Link>

                    <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
                        <Link
                            href="/"
                            className="px-3 py-2 rounded text-slate-200 hover:text-white hover:bg-[#1E3A5F] transition-colors"
                        >
                            Beranda
                        </Link>
                        <Link
                            href="/properti"
                            className="px-3 py-2 rounded text-slate-200 hover:text-white hover:bg-[#1E3A5F] transition-colors flex items-center gap-1.5"
                        >
                            <Search className="w-3.5 h-3.5" />
                            Marketplace
                        </Link>
                        <Link
                            href="/peta"
                            className="px-3 py-2 rounded text-slate-200 hover:text-white hover:bg-[#1E3A5F] transition-colors flex items-center gap-1.5"
                        >
                            <Map className="w-3.5 h-3.5" />
                            Peta Satelit
                        </Link>
                        <Link
                            href="/bandingkan"
                            className="px-3 py-2 rounded text-slate-200 hover:text-white hover:bg-[#1E3A5F] transition-colors flex items-center gap-1.5"
                        >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                            Bandingkan
                            {compareIds.length > 0 && (
                                <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold bg-[#15803D] text-white rounded tabular-nums">
                                    {compareIds.length}
                                </span>
                            )}
                        </Link>
                        {user?.role === 'admin' && (
                            <Link
                                href="/admin"
                                className="px-3 py-2 rounded text-emerald-300 hover:text-white hover:bg-[#1E3A5F] transition-colors flex items-center gap-1.5"
                            >
                                <LayoutDashboard className="w-3.5 h-3.5" />
                                Admin
                            </Link>
                        )}
                    </nav>

                    <div className="hidden md:flex items-center gap-2">
                        {user ? (
                            <>
                                <Link
                                    href="/favorit"
                                    className="px-2.5 py-2 rounded text-slate-200 hover:text-white hover:bg-[#1E3A5F] flex items-center gap-1 text-sm"
                                    title="Favorit"
                                >
                                    <Heart className="w-4 h-4" />
                                    <span className="text-xs font-semibold tabular-nums">
                                        {favoriteIds.length}
                                    </span>
                                </Link>
                                {(user.role === 'seller' || user.role === 'admin') && (
                                    <Link
                                        href="/properti/buat"
                                        className="px-3 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Pasang Iklan
                                    </Link>
                                )}
                                <Link
                                    href="/akun"
                                    className="px-3 py-1.5 rounded border border-slate-600 text-slate-100 hover:bg-[#1E3A5F] text-xs font-medium flex items-center gap-1.5"
                                >
                                    <UserIcon className="w-3.5 h-3.5" />
                                    {user.name.split(' ')[0]}
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="p-2 rounded text-slate-300 hover:text-white hover:bg-[#1E3A5F] cursor-pointer"
                                    title="Keluar"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    href="/masuk"
                                    className="px-3.5 py-2 rounded border border-slate-600 text-slate-100 hover:bg-[#1E3A5F] text-xs font-semibold transition-colors"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    href="/daftar"
                                    className="px-3.5 py-2 rounded bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                                >
                                    Daftar Gratis
                                </Link>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((v) => !v)}
                        className="md:hidden p-2 rounded text-slate-200 hover:bg-[#1E3A5F]"
                        aria-label="Toggle Menu"
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>

                {mobileOpen && (
                    <div className="md:hidden border-t border-slate-800 bg-[#102A43] px-4 py-3 flex flex-col gap-1 text-sm">
                        <Link href="/" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                            Beranda
                        </Link>
                        <Link href="/properti" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                            Marketplace
                        </Link>
                        <Link href="/peta" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                            Peta Satelit
                        </Link>
                        <Link href="/bandingkan" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                            Bandingkan ({compareIds.length})
                        </Link>
                        {user ? (
                            <>
                                <Link href="/favorit" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                                    Favorit ({favoriteIds.length})
                                </Link>
                                <Link href="/akun" className="px-3 py-2 rounded text-slate-100 hover:bg-[#1E3A5F]">
                                    Akun ({user.name})
                                </Link>
                                {(user.role === 'seller' || user.role === 'admin') && (
                                    <Link href="/properti/buat" className="px-3 py-2 rounded bg-[#15803D] text-white font-semibold mt-1">
                                        + Pasang Iklan
                                    </Link>
                                )}
                                {user.role === 'admin' && (
                                    <Link href="/admin" className="px-3 py-2 rounded text-emerald-300 hover:bg-[#1E3A5F]">
                                        Dashboard Admin
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="px-3 py-2 rounded text-left text-red-300 hover:bg-[#1E3A5F]"
                                >
                                    Keluar
                                </button>
                            </>
                        ) : (
                            <div className="flex gap-2 pt-2">
                                <Link href="/masuk" className="flex-1 text-center py-2 rounded border border-slate-600 text-white text-xs font-semibold">
                                    Masuk
                                </Link>
                                <Link href="/daftar" className="flex-1 text-center py-2 rounded bg-[#15803D] text-white text-xs font-semibold">
                                    Daftar
                                </Link>
                            </div>
                        )}
                    </div>
                )}
            </header>

            {/* <div className="bg-amber-50 border-b border-amber-200 text-amber-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 text-[11px] font-medium flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        Tahap 1 (Phase 1): Listing bertanda <strong>DATA DEMO</strong> &amp; skor banjir bertanda{' '}
                        <strong>SIMULASI DEMO</strong> bukan data resmi BPN/BNPB/BMKG.
                    </span>
                    <span className="text-amber-700 font-semibold">
                        &ldquo;Know Your Property Before You Buy.&rdquo;
                    </span>
                </div>
            </div> */}

            {visibleToast && (
                <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0B1F3A] text-white border border-emerald-500 rounded px-4 py-3 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium">{visibleToast}</span>
                    <button
                        type="button"
                        onClick={() => setDismissedToast(toastMsg)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            <main className={fullWidth ? 'flex-1' : 'flex-1'}>
                {children}
            </main>

            <footer className="bg-[#0B1F3A] text-slate-300 border-t border-slate-800 mt-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
                    <div className="md:col-span-2">
                        <div className="flex items-center gap-2.5 mb-3">
                            <div className="w-8 h-8 rounded bg-[#15803D] flex items-center justify-center">
                                <Building2 className="w-4 h-4 text-white" />
                            </div>
                            <span className="font-extrabold text-white tracking-wide">
                                SMART PROPERTY
                            </span>
                        </div>
                        <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                            Platform marketplace properti berbasis citra satelit, Geographic Information System (GIS),
                            dan analisis risiko lingkungan untuk membantu keputusan pembelian properti yang lebih terukur di Indonesia.
                        </p>
                        <p className="text-xs text-slate-500 mt-4">
                            Arsitektur siap integrasi Phase 2/3: PostgreSQL + PostGIS, DEMNAS BIG, InaRISK BNPB, BMKG, Google Maps Platform, Meta Graph API resmi, dan AI Property Intelligence.
                        </p>
                    </div>
                    <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                            Navigasi
                        </h4>
                        <ul className="space-y-2 text-sm text-slate-400">
                            <li><Link href="/properti" className="hover:text-white">Cari Properti</Link></li>
                            <li><Link href="/peta" className="hover:text-white">Eksplorasi Peta Satelit</Link></li>
                            <li><Link href="/bandingkan" className="hover:text-white">Bandingkan Properti</Link></li>
                            <li><Link href="/properti/buat" className="hover:text-white">Pasang Iklan</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
                            Akun Demo (Uji Coba)
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-400">
                            <li>Admin: <code className="text-emerald-300">admin@smartproperty.id</code></li>
                            <li>Penjual: <code className="text-emerald-300">penjual@smartproperty.id</code></li>
                            <li>Pembeli: <code className="text-emerald-300">pembeli@smartproperty.id</code></li>
                            <li>Password: <code className="text-slate-200">SmartProp123!</code></li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
                    © 2026 Smart Property — Know Your Property Before You Buy. Seluruh nilai risiko tahap ini berlabel SIMULASI DEMO.
                </div>
            </footer>
        </div>
    );
}
