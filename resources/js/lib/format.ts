import type { Property } from '../types/property';

export const FALLBACK_PROPERTY_IMAGE =
    'data:image/svg+xml;charset=UTF-8,' +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
            <rect width="800" height="500" fill="#0B1F3A"/>
            <rect x="40" y="40" width="720" height="420" fill="none" stroke="#1E3A5F" stroke-width="2"/>
            <path d="M240 310 L400 180 L560 310 L560 360 L240 360 Z" fill="#1E3A5F"/>
            <rect x="370" y="290" width="60" height="70" fill="#15803D"/>
            <text x="400" y="415" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="22" font-weight="600">SMART PROPERTY • DATA DEMO</text>
        </svg>`,
    );

export function formatIDR(amount: number, compact = false): string {
    if (!Number.isFinite(amount)) return 'Rp 0';
    if (compact) {
        if (amount >= 1_000_000_000) {
            return `Rp ${(amount / 1_000_000_000).toFixed(amount % 1_000_000_000 === 0 ? 0 : 2)} M`;
        }
        if (amount >= 1_000_000) {
            return `Rp ${(amount / 1_000_000).toFixed(0)} Jt`;
        }
    }
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export function priceUnitLabel(unit: string, tx: string): string {
    if (tx === 'sewa') {
        if (unit === 'per_bulan') return '/bulan';
        return '/tahun';
    }
    return '';
}

export function primaryImageUrl(p: Property): string {
    if (p.images && p.images.length > 0) {
        const primary = p.images.find((i) => i.is_primary);
        return primary?.url || p.images[0].url;
    }
    return FALLBACK_PROPERTY_IMAGE;
}

export function floodBadgeStyle(score: number): {
    label: string;
    bg: string;
    text: string;
    border: string;
    hex: string;
} {
    if (score <= 20) {
        return {
            label: 'Sangat Rendah',
            bg: 'bg-emerald-50',
            text: 'text-emerald-800',
            border: 'border-emerald-200',
            hex: '#15803D',
        };
    }
    if (score <= 40) {
        return {
            label: 'Rendah',
            bg: 'bg-sky-50',
            text: 'text-sky-800',
            border: 'border-sky-200',
            hex: '#0369A1',
        };
    }
    if (score <= 60) {
        return {
            label: 'Sedang',
            bg: 'bg-amber-50',
            text: 'text-amber-800',
            border: 'border-amber-200',
            hex: '#B45309',
        };
    }
    if (score <= 80) {
        return {
            label: 'Tinggi',
            bg: 'bg-orange-50',
            text: 'text-orange-800',
            border: 'border-orange-200',
            hex: '#C2410C',
        };
    }
    return {
        label: 'Sangat Tinggi',
        bg: 'bg-red-50',
        text: 'text-red-800',
        border: 'border-red-200',
        hex: '#B91C1C',
    };
}

export function propertyTypeLabel(t: string): string {
    const map: Record<string, string> = {
        rumah: 'Rumah',
        tanah: 'Tanah',
        ruko: 'Ruko',
        apartemen: 'Apartemen',
        villa: 'Villa',
        gudang: 'Gudang',
        bangunan: 'Bangunan',
    };
    return map[t] ?? t;
}

export function roadAccessLabel(r: string): string {
    const map: Record<string, string> = {
        jalan_utama: 'Jalan Utama',
        jalan_lingkungan: 'Jalan Lingkungan',
        gang_mobil: 'Gang Mobil',
        gang_motor: 'Gang Motor',
    };
    return map[r] ?? r;
}

export function amenityCategoryLabel(c: string): string {
    const map: Record<string, string> = {
        sekolah: 'Sekolah',
        rumah_sakit: 'Rumah Sakit',
        pasar: 'Pasar',
        mall: 'Mall',
        spbu: 'SPBU',
        tempat_ibadah: 'Tempat Ibadah',
        stasiun: 'Stasiun',
        terminal: 'Terminal',
        jalan_utama: 'Jalan Utama',
    };
    return map[c] ?? c;
}

export function haversineMeters(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
): number {
    const R = 6371000;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseGeoJSONPolygon(raw?: string | null): [number, number][] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw) as {
            type?: string;
            coordinates?: [number, number][][];
        };
        const ring = parsed?.coordinates?.[0];
        if (!Array.isArray(ring)) return [];
        return ring.map(([lng, lat]) => [lat, lng]);
    } catch {
        return [];
    }
}

export function polygonAreaSqm(points: [number, number][]): number {
    if (points.length < 3) return 0;
    const R = 6378137;
    const toRad = (d: number) => (d * Math.PI) / 180;
    let sum = 0;
    for (let i = 0; i < points.length; i++) {
        const [lat1, lon1] = points[i];
        const [lat2, lon2] = points[(i + 1) % points.length];
        sum +=
            toRad(lon2 - lon1) *
            (2 + Math.sin(toRad(lat1)) + Math.sin(toRad(lat2)));
    }
    return Math.abs((sum * R * R) / 2);
}

export function polygonPerimeterM(points: [number, number][]): number {
    if (points.length < 2) return 0;
    let total = 0;
    for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        total += haversineMeters(a[0], a[1], b[0], b[1]);
    }
    return total;
}

export function googleEarthWebUrl(lat: number, lng: number): string {
    return `https://earth.google.com/web/@${lat.toFixed(6)},${lng.toFixed(6)},80a,320d,35y,0h,45t,0r`;
}

export function googleStreetViewUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lng.toFixed(6)}`;
}
