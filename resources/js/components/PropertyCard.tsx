import { Link, router, usePage } from '@inertiajs/react';
import {
    BadgeCheck,
    Bath,
    BedDouble,
    Building,
    GitCompareArrows,
    Heart,
    MapPin,
    Maximize2,
    ShieldAlert,
} from 'lucide-react';
import {
    FALLBACK_PROPERTY_IMAGE,
    floodBadgeStyle,
    formatIDR,
    priceUnitLabel,
    primaryImageUrl,
    propertyTypeLabel,
} from '../lib/format';
import type { Property, SharedProps } from '../types/property';

interface PropertyCardProps {
    property: Property;
    layout?: 'grid' | 'list';
}

export default function PropertyCard({ property, layout = 'grid' }: PropertyCardProps) {
    const { auth, favoriteIds = [], compareIds = [] } = usePage<SharedProps>().props;
    const isFav = favoriteIds.includes(property.id);
    const isCmp = compareIds.includes(property.id);
    const floodScore = property.risk?.flood_score ?? 0;
    const floodStyle = floodBadgeStyle(floodScore);
    const isFacebook = property.source?.source_type === 'facebook';

    const toggleFavorite = () => {
        if (!auth?.user) {
            router.visit('/masuk');
            return;
        }
        if (isFav) {
            router.delete(`/favorit/${property.slug}`, { preserveScroll: true });
        } else {
            router.post(`/favorit/${property.slug}`, {}, { preserveScroll: true });
        }
    };

    const toggleCompare = () => {
        if (isCmp) {
            router.delete(`/bandingkan/${property.slug}`, { preserveScroll: true });
        } else {
            router.post(`/bandingkan/${property.slug}`, {}, { preserveScroll: true });
        }
    };

    const isList = layout === 'list';

    return (
        <article
            className={`bg-white border border-slate-200 rounded overflow-hidden hover:border-[#1E3A5F] transition-colors flex ${
                isList ? 'flex-col md:flex-row' : 'flex-col'
            }`}
        >
            <div className={`relative bg-slate-100 shrink-0 ${isList ? 'md:w-80 h-56 md:h-auto' : 'h-52'}`}>
                <img
                    src={primaryImageUrl(property)}
                    alt={property.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.src = FALLBACK_PROPERTY_IMAGE;
                    }}
                />
                <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                    <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded ${
                            property.transaction_type === 'jual'
                                ? 'bg-[#0B1F3A] text-white'
                                : 'bg-[#15803D] text-white'
                        }`}
                    >
                        {property.transaction_type === 'jual' ? 'Dijual' : 'Disewa'}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-white text-slate-800 border border-slate-200 rounded">
                        {propertyTypeLabel(property.property_type)}
                    </span>
                    {property.is_demo && (
                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-100 text-amber-900 border border-amber-300 rounded">
                            Data Demo
                        </span>
                    )}
                </div>

                <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                    <button
                        type="button"
                        onClick={toggleFavorite}
                        title={isFav ? 'Hapus Favorit' : 'Simpan Favorit'}
                        className={`w-8 h-8 rounded flex items-center justify-center border cursor-pointer transition-colors ${
                            isFav
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                        type="button"
                        onClick={toggleCompare}
                        title={isCmp ? 'Hapus dari Perbandingan' : 'Bandingkan'}
                        className={`w-8 h-8 rounded flex items-center justify-center border cursor-pointer transition-colors ${
                            isCmp
                                ? 'bg-[#15803D] text-white border-[#15803D]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                    >
                        <GitCompareArrows className="w-4 h-4" />
                    </button>
                </div>

                <div className="absolute bottom-2.5 left-2.5 flex flex-wrap gap-1.5">
                    {isFacebook && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-700 text-white rounded">
                            Sumber: Facebook
                        </span>
                    )}
                    {property.verification_status === 'terverifikasi' ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-700 text-white rounded flex items-center gap-1">
                            <BadgeCheck className="w-3 h-3" /> Terverifikasi
                        </span>
                    ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-600 text-white rounded flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Belum Diverifikasi
                        </span>
                    )}
                </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                    <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="text-lg font-extrabold text-[#0B1F3A] tabular-nums leading-tight">
                            {formatIDR(property.price)}
                            <span className="text-xs font-semibold text-slate-500">
                                {priceUnitLabel(property.price_unit, property.transaction_type)}
                            </span>
                        </div>
                        <span className="px-2 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200 rounded shrink-0">
                            {property.certificate_status}
                        </span>
                    </div>

                    <Link
                        href={`/properti/${property.slug}`}
                        className="text-sm font-bold text-slate-900 hover:text-[#15803D] line-clamp-2 transition-colors"
                    >
                        {property.title}
                    </Link>

                    {property.location && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#1E3A5F] shrink-0" />
                            <span className="truncate">
                                {property.location.district}, {property.location.city}, {property.location.province}
                            </span>
                        </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                        <div className="flex items-center gap-1" title="Luas Tanah">
                            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold tabular-nums">LT {property.land_area} m²</span>
                        </div>
                        <div className="flex items-center gap-1" title="Luas Bangunan">
                            <Building className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold tabular-nums">LB {property.building_area} m²</span>
                        </div>
                        <div className="flex items-center gap-1" title="Kamar Tidur / Mandi">
                            <BedDouble className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-semibold tabular-nums">{property.bedrooms} KT</span>
                            <Bath className="w-3 h-3 text-slate-400 ml-1" />
                            <span className="font-semibold tabular-nums">{property.bathrooms}</span>
                        </div>
                    </div>

                    {property.risk && (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded border ${floodStyle.bg} ${floodStyle.text} ${floodStyle.border}`}
                            >
                                Risiko Banjir: {property.risk.flood_score}/100 ({floodStyle.label})
                            </span>
                            {property.location && (
                                <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                                    Elev. {property.location.elevation_m.toFixed(1)} mdpl
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                    <Link
                        href={`/properti/${property.slug}`}
                        className="flex-1 text-center py-2 px-3 rounded bg-[#0B1F3A] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors"
                    >
                        Lihat Detail
                    </Link>
                    <Link
                        href={`/peta?focus=${property.slug}`}
                        className="py-2 px-3 rounded border border-slate-300 hover:border-[#15803D] hover:text-[#15803D] text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                        <MapPin className="w-3.5 h-3.5" />
                        Lihat di Peta
                    </Link>
                </div>
            </div>
        </article>
    );
}
