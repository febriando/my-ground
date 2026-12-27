package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"

	"go.laravel.com/model"
	"go.laravel.com/str"

	"app/models"
)

type GeoJSONPolygon struct {
	Type        string        `json:"type"`
	Coordinates [][][]float64 `json:"coordinates"`
}

type ElevationPoint struct {
	DistanceM  int64   `json:"distance_m"`
	ElevationM float64 `json:"elevation_m"`
	Label      string  `json:"label"`
}

func UniquePropertySlug(ctx context.Context, title string) (string, error) {
	base := str.Slug(title)
	if base == "" {
		base = "properti"
	}

	slug := base
	for i := 2; i < 100; i++ {
		exists, err := model.Query[models.Property]().WhereEq("slug", slug).Exists(ctx)
		if err != nil {
			return "", fmt.Errorf("check slug uniqueness: %w", err)
		}
		if !exists {
			return slug, nil
		}
		slug = fmt.Sprintf("%s-%d", base, i)
	}

	return fmt.Sprintf("%s-%d", base, 999), nil
}

func BuildRectPolygonGeoJSON(lat, lng, widthM, heightM float64) string {
	dLat := (heightM / 2.0) / 111320.0
	cosLat := math.Cos(lat * math.Pi / 180.0)
	if math.Abs(cosLat) < 0.01 {
		cosLat = 0.01
	}
	dLng := (widthM / 2.0) / (111320.0 * cosLat)

	poly := GeoJSONPolygon{
		Type: "Polygon",
		Coordinates: [][][]float64{{
			{round6(lng - dLng), round6(lat - dLat)},
			{round6(lng + dLng), round6(lat - dLat)},
			{round6(lng + dLng), round6(lat + dLat)},
			{round6(lng - dLng), round6(lat + dLat)},
			{round6(lng - dLng), round6(lat - dLat)},
		}},
	}

	raw, _ := json.Marshal(poly)
	return string(raw)
}

func BuildCirclePolygonGeoJSON(lat, lng, radiusM float64, segments int) string {
	if segments < 12 {
		segments = 16
	}
	cosLat := math.Cos(lat * math.Pi / 180.0)
	if math.Abs(cosLat) < 0.01 {
		cosLat = 0.01
	}

	ring := make([][]float64, 0, segments+1)
	for i := 0; i <= segments; i++ {
		angle := float64(i) * (2.0 * math.Pi / float64(segments))
		wobble := 1.0 + 0.14*math.Sin(angle*3.0) + 0.08*math.Cos(angle*2.0)
		dLat := (radiusM * wobble * math.Sin(angle)) / 111320.0
		dLng := (radiusM * wobble * math.Cos(angle)) / (111320.0 * cosLat)
		ring = append(ring, []float64{round6(lng + dLng), round6(lat + dLat)})
	}

	poly := GeoJSONPolygon{
		Type:        "Polygon",
		Coordinates: [][][]float64{ring},
	}

	raw, _ := json.Marshal(poly)
	return string(raw)
}

func BuildElevationProfileJSON(elev, avgSurrounding float64) string {
	diff := elev - avgSurrounding
	points := []ElevationPoint{
		{DistanceM: -200, ElevationM: round1(avgSurrounding + diff*0.2 + 1.4), Label: "-200m"},
		{DistanceM: -100, ElevationM: round1(avgSurrounding + diff*0.4 + 0.6), Label: "-100m"},
		{DistanceM: -50, ElevationM: round1(avgSurrounding + diff*0.7), Label: "-50m"},
		{DistanceM: 0, ElevationM: round1(elev), Label: "Lokasi"},
		{DistanceM: 50, ElevationM: round1(avgSurrounding + diff*0.65 - 0.3), Label: "+50m"},
		{DistanceM: 100, ElevationM: round1(avgSurrounding + diff*0.35 - 0.7), Label: "+100m"},
		{DistanceM: 200, ElevationM: round1(avgSurrounding - 0.5), Label: "+200m"},
	}
	raw, _ := json.Marshal(points)
	return string(raw)
}

func SeedDefaultAnalysisForProperty(ctx context.Context, p *models.Property, loc *models.PropertyLocation, floodScore int64, isDemo bool) error {
	if floodScore <= 0 {
		floodScore = 28
		if loc.ElevationM > 0 && loc.ElevationM < 10 {
			floodScore = 54
		} else if loc.ElevationM >= 50 {
			floodScore = 16
		}
	}

	side := math.Sqrt(math.Max(float64(p.LandArea), 60))
	widthM := side * 0.8
	heightM := side * 1.25

	boundary := models.PropertyBoundary{
		PropertyID:     p.ID,
		PolygonGeoJSON: BuildRectPolygonGeoJSON(loc.Latitude, loc.Longitude, widthM, heightM),
		AreaSqmCalc:    float64(p.LandArea),
		AccuracyNote:   "Perkiraan polygon demo berdasarkan luas tanah & titik koordinat input.",
		SourceName:     "Input Koordinat / Estimasi Demo",
		IsDemo:         isDemo,
	}
	if err := model.Create(ctx, &boundary); err != nil {
		return fmt.Errorf("create boundary: %w", err)
	}

	pros := []string{
		fmt.Sprintf("Akses jalan kategori %s (±%d m ke jalan utama)", strings.ReplaceAll(p.RoadAccess, "_", " "), loc.NearestMainRoadM),
		fmt.Sprintf("Status sertifikat %s dengan informasi awal lengkap", p.CertificateStatus),
		"Lokasi mudah diakses untuk peninjauan langsung dan analisis citra satelit",
	}
	cons := []string{
		"Status hukum tanah dan batas fisik tetap wajib diverifikasi melalui BPN/notaris",
		"Data elevasi dan genangan merupakan simulasi demo tahap awal (bukan survei resmi)",
	}
	if floodScore > 45 {
		cons = append(cons, "Skor simulasi risiko banjir tergolong sedang-tinggi; periksa saluran drainase sekitar")
	}

	prosRaw, _ := json.Marshal(pros)
	consRaw, _ := json.Marshal(cons)
	elevDiff := loc.ElevationM - loc.SurroundingAvgElevation
	elevRelation := "relatif setara dengan lingkungan sekitarnya"
	if elevDiff < -1 {
		elevRelation = "relatif lebih rendah dibandingkan lingkungan sekitarnya"
	} else if elevDiff > 1 {
		elevRelation = "relatif lebih tinggi dibandingkan lingkungan sekitarnya"
	}

	summary := fmt.Sprintf(
		"Properti ini memiliki akses sekitar %d m menuju jalan utama. Lokasinya berada pada elevasi %.1f mdpl (%s). Perlu dilakukan pemeriksaan lapangan lebih lanjut terhadap riwayat genangan lokal, kondisi drainase, serta keabsahan dokumen legalitas. (Catatan: analisis otomatis berbasis data demo.)",
		loc.NearestMainRoadM, loc.ElevationM, elevRelation,
	)

	var aqi int64 = 58
	faultDist := 18.5
	faultName := "Referensi Sesar Regional (Demo)"
	risk := models.EnvironmentalRisk{
		PropertyID:            p.ID,
		FloodScore:            floodScore,
		FloodCategory:         models.FloodCategory(floodScore),
		EarthquakeZone:        "Zona Sedang (Simulasi Demo)",
		EarthquakeScore:       38,
		ActiveFaultDistanceKm: &faultDist,
		NearestFaultName:      &faultName,
		LandslideScore:        18,
		LandslideCategory:     models.LandslideCategory(18),
		AirQualityIndex:       &aqi,
		BuildingDensity:       "sedang",
		GreenSpacePct:         26.0,
		NoiseLevel:            "sedang",
		DrainageCondition:     "sedang",
		DrainageDistanceM:     45,
		BasinRisk:             floodScore >= 55,
		ElevationProfileJSON:  BuildElevationProfileJSON(loc.ElevationM, loc.SurroundingAvgElevation),
		AISummary:             summary,
		AIProsJSON:            string(prosRaw),
		AIConsJSON:            string(consRaw),
		AIPriceVerdict:        "Harga estimasi kompetitif dibandingkan rata-rata simulasi area sekitar. Diperlukan perbandingan transaksi aktual.",
		DataSource:            "Smart Property Demo GIS Engine (Tahap 1)",
		IsDemo:                true,
	}
	if err := model.Create(ctx, &risk); err != nil {
		return fmt.Errorf("create risk: %w", err)
	}

	scenarios := []struct {
		level  string
		label  string
		min    int64
		max    int64
		radius float64
		note   string
	}{
		{"ringan", "Genangan Ringan", 10, 25, 110, "Potensi genangan terbatas pada saluran air atau cekungan jalan lokal."},
		{"sedang", "Banjir Sedang", 25, 60, 210, "Meluas ke area jalan lingkungan dan halaman dengan elevasi rendah."},
		{"tinggi", "Banjir Tinggi", 60, 120, 340, "Potensi genangan meluas pada radius sekitar aliran sungai/drainase utama."},
		{"ekstrem", "Skenario Ekstrem", 120, 220, 500, "Skenario curah hujan ekstrem 100 tahunan (ilustrasi simulasi demo)."},
	}
	for _, s := range scenarios {
		sc := models.FloodScenario{
			PropertyID:      p.ID,
			Level:           s.level,
			Label:           s.label,
			DepthCmMin:      s.min,
			DepthCmMax:      s.max,
			AffectedRadiusM: int64(s.radius),
			RiskNote:        s.note,
			PolygonGeoJSON:  BuildCirclePolygonGeoJSON(loc.Latitude-0.0005, loc.Longitude+0.0004, s.radius, 20),
			IsDemo:          true,
		}
		if err := model.Create(ctx, &sc); err != nil {
			return fmt.Errorf("create flood scenario %s: %w", s.level, err)
		}
	}

	return nil
}

func round6(v float64) float64 {
	return math.Round(v*1e6) / 1e6
}

func round1(v float64) float64 {
	return math.Round(v*10) / 10
}
