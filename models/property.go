package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

const (
	VerifyPending  = "belum_diverifikasi"
	VerifyVerified = "terverifikasi"
	VerifyRejected = "ditolak"
)

const (
	ListingActive = "aktif"
	ListingDraft  = "draft"
	ListingSold   = "terjual"
	ListingRented = "disewa"
	ListingArch   = "arsip"
)

type Property struct {
	model.Model

	ID                 int64      `json:"id"`
	UserID             int64      `json:"user_id"`
	SourceID           *int64     `json:"source_id"`
	Title              string     `json:"title"`
	Slug               string     `json:"slug"`
	Description        string     `json:"description"`
	TransactionType    string     `json:"transaction_type"`
	PropertyType       string     `json:"property_type"`
	Price              int64      `json:"price"`
	PriceUnit          string     `json:"price_unit"`
	LandArea           int64      `json:"land_area"`
	BuildingArea       int64      `json:"building_area"`
	Bedrooms           int64      `json:"bedrooms"`
	Bathrooms          int64      `json:"bathrooms"`
	Floors             int64      `json:"floors"`
	Carport            int64      `json:"carport"`
	CertificateStatus  string     `json:"certificate_status"`
	RoadAccess         string     `json:"road_access"`
	RoadWidthM         float64    `json:"road_width_m"`
	Facing             *string    `json:"facing"`
	ElectricityVA      int64      `json:"electricity_va"`
	WaterSource        *string    `json:"water_source"`
	YearBuilt          *int64     `json:"year_built"`
	Condition          string     `json:"condition"`
	VideoURL           *string    `json:"video_url"`
	SellerName         string     `json:"seller_name"`
	SellerPhone        string     `json:"seller_phone"`
	SellerWhatsapp     *string    `json:"seller_whatsapp"`
	VerificationStatus string     `json:"verification_status" db:",default"`
	ListingStatus      string     `json:"listing_status" db:",default"`
	IsFeatured         bool       `json:"is_featured" db:",default"`
	IsDemo             bool       `json:"is_demo" db:",default"`
	ExternalURL        *string    `json:"external_url"`
	PostedAt           *time.Time `json:"posted_at"`
	FetchedAt          *time.Time `json:"fetched_at"`
	ViewsCount         int64      `json:"views_count" db:",default"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`

	User             *User             `json:"user,omitzero" model:"belongs_to"`
	Source           *PropertySource   `json:"source,omitzero" model:"belongs_to,foreign_key=source_id"`
	Images           []PropertyImage   `json:"images,omitzero" model:"has_many"`
	Location         *PropertyLocation `json:"location,omitzero" model:"has_one"`
	Boundary         *PropertyBoundary `json:"boundary,omitzero" model:"has_one"`
	Amenities        []PropertyAmenity `json:"amenities,omitzero" model:"has_many"`
	Risk             *EnvironmentalRisk `json:"risk,omitzero" model:"has_one"`
	FloodScenarios   []FloodScenario   `json:"flood_scenarios,omitzero" model:"has_many"`
	HistoricalFloods []HistoricalFlood `json:"historical_floods,omitzero" model:"has_many"`
	Prices           []PropertyPrice   `json:"prices,omitzero" model:"has_many"`
}

func (p Property) RouteKeyName() string {
	return "slug"
}

func UpdateProperty(property *Property) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user != nil && (user.IsAdmin() || user.ID == property.UserID))
	}
}

func DeleteProperty(property *Property) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user != nil && (user.IsAdmin() || user.ID == property.UserID))
	}
}

func FloodCategory(score int64) string {
	switch {
	case score <= 20:
		return "Risiko Sangat Rendah"
	case score <= 40:
		return "Risiko Rendah"
	case score <= 60:
		return "Risiko Sedang"
	case score <= 80:
		return "Risiko Tinggi"
	default:
		return "Risiko Sangat Tinggi"
	}
}

func LandslideCategory(score int64) string {
	switch {
	case score <= 25:
		return "Risiko Rendah"
	case score <= 55:
		return "Risiko Sedang"
	default:
		return "Risiko Tinggi"
	}
}

type PropertyImage struct {
	model.Model

	ID         int64     `json:"id"`
	PropertyID int64     `json:"property_id"`
	URL        string    `json:"url"`
	Caption    *string   `json:"caption"`
	IsPrimary  bool      `json:"is_primary" db:",default"`
	SortOrder  int64     `json:"sort_order" db:",default"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type PropertyLocation struct {
	model.Model

	ID                      int64     `json:"id"`
	PropertyID              int64     `json:"property_id"`
	Province                string    `json:"province"`
	City                    string    `json:"city"`
	District                string    `json:"district"`
	Subdistrict             string    `json:"subdistrict"`
	Address                 string    `json:"address"`
	PostalCode              *string   `json:"postal_code"`
	Latitude                float64   `json:"latitude"`
	Longitude               float64   `json:"longitude"`
	ElevationM              float64   `json:"elevation_m"`
	SurroundingAvgElevation float64   `json:"surrounding_avg_elevation_m" db:"surrounding_avg_elevation_m"`
	SlopeDeg                float64   `json:"slope_deg"`
	NearestMainRoadM        int64     `json:"nearest_main_road_m"`
	NearestRiverM           int64     `json:"nearest_river_m"`
	RiverName               *string   `json:"river_name"`
	GeomWKT                 *string   `json:"geom_wkt"`
	CreatedAt               time.Time `json:"created_at"`
	UpdatedAt               time.Time `json:"updated_at"`
}

type PropertyBoundary struct {
	model.Model

	ID             int64     `json:"id"`
	PropertyID     int64     `json:"property_id"`
	PolygonGeoJSON string    `json:"polygon_geojson" db:"polygon_geojson"`
	AreaSqmCalc    float64   `json:"area_sqm_calc"`
	AccuracyNote   string    `json:"accuracy_note"`
	SourceName     string    `json:"source_name"`
	IsDemo         bool      `json:"is_demo" db:",default"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type PropertyAmenity struct {
	model.Model

	ID           int64     `json:"id"`
	PropertyID   int64     `json:"property_id"`
	Category     string    `json:"category"`
	Name         string    `json:"name"`
	DistanceM    int64     `json:"distance_m"`
	Latitude     float64   `json:"latitude"`
	Longitude    float64   `json:"longitude"`
	DriveMinutes int64     `json:"drive_minutes"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type EnvironmentalRisk struct {
	model.Model

	ID                    int64     `json:"id"`
	PropertyID            int64     `json:"property_id"`
	FloodScore            int64     `json:"flood_score"`
	FloodCategory         string    `json:"flood_category"`
	EarthquakeZone        string    `json:"earthquake_zone"`
	EarthquakeScore       int64     `json:"earthquake_score"`
	ActiveFaultDistanceKm *float64  `json:"active_fault_distance_km"`
	NearestFaultName      *string   `json:"nearest_fault_name"`
	LandslideScore        int64     `json:"landslide_score"`
	LandslideCategory     string    `json:"landslide_category"`
	AirQualityIndex       *int64    `json:"air_quality_index"`
	BuildingDensity       string    `json:"building_density"`
	GreenSpacePct         float64   `json:"green_space_pct"`
	NoiseLevel            string    `json:"noise_level"`
	DrainageCondition     string    `json:"drainage_condition"`
	DrainageDistanceM     int64     `json:"drainage_distance_m"`
	BasinRisk             bool      `json:"basin_risk"`
	ElevationProfileJSON  string    `json:"elevation_profile_json" db:"elevation_profile_json"`
	AISummary             string    `json:"ai_summary" db:"ai_summary"`
	AIProsJSON            string    `json:"ai_pros_json" db:"ai_pros_json"`
	AIConsJSON            string    `json:"ai_cons_json" db:"ai_cons_json"`
	AIPriceVerdict        string    `json:"ai_price_verdict" db:"ai_price_verdict"`
	DataSource            string     `json:"data_source"`
	GeoDataMode           string     `json:"geo_data_mode" db:",default"`
	GeoSyncedAt           *time.Time `json:"geo_synced_at"`
	IsDemo                bool       `json:"is_demo" db:",default"`
	CreatedAt             time.Time `json:"created_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}

type FloodScenario struct {
	model.Model

	ID              int64     `json:"id"`
	PropertyID      int64     `json:"property_id"`
	Level           string    `json:"level"`
	Label           string    `json:"label"`
	DepthCmMin      int64     `json:"depth_cm_min"`
	DepthCmMax      int64     `json:"depth_cm_max"`
	AffectedRadiusM int64     `json:"affected_radius_m"`
	RiskNote        string    `json:"risk_note"`
	PolygonGeoJSON  string    `json:"polygon_geojson" db:"polygon_geojson"`
	IsDemo          bool      `json:"is_demo" db:",default"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}

type HistoricalFlood struct {
	model.Model

	ID           int64     `json:"id"`
	PropertyID   int64     `json:"property_id"`
	EventYear    int64     `json:"event_year"`
	LocationNote string    `json:"location_note"`
	ImpactLevel  string    `json:"impact_level"`
	SourceName   string    `json:"source_name"`
	Notes        string    `json:"notes"`
	IsDemo       bool      `json:"is_demo" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type PropertyPrice struct {
	model.Model

	ID             int64     `json:"id"`
	PropertyID     int64     `json:"property_id"`
	Year           int64     `json:"year"`
	PricePerSqm    int64     `json:"price_per_sqm"`
	EstimatedTotal int64     `json:"estimated_total"`
	SourceLabel    string    `json:"source_label"`
	IsDemo         bool      `json:"is_demo" db:",default"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}
