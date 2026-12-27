export interface User {
    id: number;
    name: string;
    email: string;
    role: 'buyer' | 'seller' | 'admin';
    phone: string | null;
    agency_name: string | null;
    is_active: boolean;
    created_at: string;
}

export interface PropertySource {
    id: number;
    name: string;
    code: string;
    source_type: string;
    updated_at_source: string;
    resolution: string;
    coverage_area: string;
    accuracy_level: string;
    limitations: string;
    api_status: string;
    source_url: string | null;
}

export interface PropertyImage {
    id: number;
    property_id: number;
    url: string;
    caption: string | null;
    is_primary: boolean;
    sort_order: number;
}

export interface PropertyLocation {
    id: number;
    property_id: number;
    province: string;
    city: string;
    district: string;
    subdistrict: string;
    address: string;
    postal_code: string | null;
    latitude: number;
    longitude: number;
    elevation_m: number;
    surrounding_avg_elevation_m: number;
    slope_deg: number;
    nearest_main_road_m: number;
    nearest_river_m: number;
    river_name: string | null;
    geom_wkt: string | null;
}

export interface PropertyBoundary {
    id: number;
    property_id: number;
    polygon_geojson: string;
    area_sqm_calc: number;
    accuracy_note: string;
    source_name: string;
    is_demo: boolean;
}

export interface PropertyAmenity {
    id: number;
    property_id: number;
    category: string;
    name: string;
    distance_m: number;
    latitude: number;
    longitude: number;
    drive_minutes: number;
}

export interface EnvironmentalRisk {
    id: number;
    property_id: number;
    flood_score: number;
    flood_category: string;
    earthquake_zone: string;
    earthquake_score: number;
    active_fault_distance_km: number | null;
    nearest_fault_name: string | null;
    landslide_score: number;
    landslide_category: string;
    air_quality_index: number | null;
    building_density: string;
    green_space_pct: number;
    noise_level: string;
    drainage_condition: string;
    drainage_distance_m: number;
    basin_risk: boolean;
    elevation_profile_json: string;
    ai_summary: string;
    ai_pros_json: string;
    ai_cons_json: string;
    ai_price_verdict: string;
    data_source: string;
    geo_data_mode?: 'demo' | 'hybrid_dem' | string;
    geo_synced_at?: string | null;
    is_demo: boolean;
}

export interface FloodScenario {
    id: number;
    property_id: number;
    level: 'ringan' | 'sedang' | 'tinggi' | 'ekstrem';
    label: string;
    depth_cm_min: number;
    depth_cm_max: number;
    affected_radius_m: number;
    risk_note: string;
    polygon_geojson: string;
    is_demo: boolean;
}

export interface HistoricalFlood {
    id: number;
    property_id: number;
    event_year: number;
    location_note: string;
    impact_level: string;
    source_name: string;
    notes: string;
    is_demo: boolean;
}

export interface PropertyPrice {
    id: number;
    property_id: number;
    year: number;
    price_per_sqm: number;
    estimated_total: number;
    source_label: string;
    is_demo: boolean;
}

export interface Property {
    id: number;
    user_id: number;
    source_id: number | null;
    title: string;
    slug: string;
    description: string;
    transaction_type: 'jual' | 'sewa';
    property_type: string;
    price: number;
    price_unit: string;
    land_area: number;
    building_area: number;
    bedrooms: number;
    bathrooms: number;
    floors: number;
    carport: number;
    certificate_status: string;
    road_access: string;
    road_width_m: number;
    facing: string | null;
    electricity_va: number;
    water_source: string | null;
    year_built: number | null;
    condition: string;
    video_url: string | null;
    seller_name: string;
    seller_phone: string;
    seller_whatsapp: string | null;
    verification_status: 'belum_diverifikasi' | 'terverifikasi' | 'ditolak';
    listing_status: string;
    is_featured: boolean;
    is_demo: boolean;
    external_url: string | null;
    posted_at: string | null;
    fetched_at: string | null;
    views_count: number;
    created_at: string;

    source?: PropertySource | null;
    images?: PropertyImage[];
    location?: PropertyLocation | null;
    boundary?: PropertyBoundary | null;
    amenities?: PropertyAmenity[];
    risk?: EnvironmentalRisk | null;
    flood_scenarios?: FloodScenario[];
    historical_floods?: HistoricalFlood[];
    prices?: PropertyPrice[];
}

export interface SharedProps {
    name: string;
    auth: { user: User | null };
    favoriteIds: number[];
    compareIds: number[];
    [key: string]: unknown;
}
