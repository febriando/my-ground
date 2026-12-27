package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/hash"
	"go.laravel.com/model"

	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	if count, err := model.Query[models.Property]().Count(ctx); err == nil && count > 0 {
		return nil
	}

	password, err := hash.Make(ctx, "SmartProp123!")
	if err != nil {
		return err
	}

	adminPhone := "081260001001"
	adminAgency := "Smart Property HQ"
	admin := models.User{
		Name:       "Raka Pratama (Admin)",
		Email:      "admin@smartproperty.id",
		Role:       models.RoleAdmin,
		Phone:      &adminPhone,
		AgencyName: &adminAgency,
		IsActive:   true,
		Password:   password,
	}
	if err := model.Create(ctx, &admin); err != nil {
		return err
	}

	sellerPhone := "081260002002"
	sellerAgency := "Nusantara Realty Partner"
	seller := models.User{
		Name:       "Budi Santoso (Penjual)",
		Email:      "penjual@smartproperty.id",
		Role:       models.RoleSeller,
		Phone:      &sellerPhone,
		AgencyName: &sellerAgency,
		IsActive:   true,
		Password:   password,
	}
	if err := model.Create(ctx, &seller); err != nil {
		return err
	}

	buyerPhone := "081260003003"
	buyer := models.User{
		Name:     "Siti Rahmawati (Pembeli)",
		Email:    "pembeli@smartproperty.id",
		Role:     models.RoleBuyer,
		Phone:    &buyerPhone,
		IsActive: true,
		Password: password,
	}
	if err := model.Create(ctx, &buyer); err != nil {
		return err
	}

	sources, err := seedPropertySources(ctx)
	if err != nil {
		return err
	}

	return seedDemoProperties(ctx, seller.ID, admin.ID, sources)
}

func seedPropertySources(ctx context.Context) (map[string]int64, error) {
	urlPtr := func(s string) *string { return &s }

	defs := []models.PropertySource{
		{
			Name:            "Smart Property Listing Demo",
			Code:            "internal_demo",
			SourceType:      "internal",
			UpdatedAtSource: "2026-12-28",
			Resolution:      "Per Bidang (Simulasi)",
			CoverageArea:    "Medan, Deli Serdang, Jakarta, Bandung, Surabaya, Yogyakarta, Bali",
			AccuracyLevel:   "Demo / Simulasi",
			Limitations:     "Seluruh listing bertanda DATA DEMO dibuat untuk keperluan demonstrasi platform dan bukan penawaran nyata.",
			APIStatus:       "demo",
			SourceURL:       nil,
		},
		{
			Name:            "Facebook Marketplace / Grup (Input Manual)",
			Code:            "facebook_manual",
			SourceType:      "facebook",
			UpdatedAtSource: "2026-12-28",
			Resolution:      "Per Postingan",
			CoverageArea:    "Nasional (Input Manual Legal)",
			AccuracyLevel:   "Belum Diverifikasi",
			Limitations:     "Tidak menggunakan scraping ilegal. Data dimasukkan manual atau via CSV sampai izin resmi Meta Graph API tersedia.",
			APIStatus:       "manual_only",
			SourceURL:       urlPtr("https://www.facebook.com/marketplace"),
		},
		{
			Name:            "OpenStreetMap (OSM)",
			Code:            "osm",
			SourceType:      "government_gis",
			UpdatedAtSource: "Berkelanjutan",
			Resolution:      "Vektor Jalan & POI",
			CoverageArea:    "Global / Indonesia",
			AccuracyLevel:   "Sedang–Tinggi",
			Limitations:     "Kelengkapan POI bergantung pada kontribusi komunitas di masing-masing kelurahan.",
			APIStatus:       "demo",
			SourceURL:       urlPtr("https://www.openstreetmap.org"),
		},
		{
			Name:            "Esri World Imagery (Citra Satelit)",
			Code:            "esri_sat",
			SourceType:      "government_gis",
			UpdatedAtSource: "Periodik (2024–2026)",
			Resolution:      "0.3m – 1m",
			CoverageArea:    "Global / Indonesia",
			AccuracyLevel:   "Tinggi (Visual)",
			Limitations:     "Tanggal akuisisi citra bervariasi per wilayah; batas visual tidak menggantikan pengukuran BPN.",
			APIStatus:       "demo",
			SourceURL:       urlPtr("https://www.arcgis.com"),
		},
		{
			Name:            "DEMNAS BIG (Siap Integrasi Phase 2)",
			Code:            "demnas_big",
			SourceType:      "government_gis",
			UpdatedAtSource: "Arsip Nasional BIG",
			Resolution:      "0.27 arcsecond (~8.3m)",
			CoverageArea:    "Seluruh Indonesia",
			AccuracyLevel:   "Tinggi (Elevasi)",
			Limitations:     "Saat ini menggunakan nilai simulasi demo; koneksi GeoTIFF/API DEMNAS dijadwalkan pada Phase 2.",
			APIStatus:       "planned",
			SourceURL:       urlPtr("https://tanahair.indonesia.go.id"),
		},
		{
			Name:            "InaRISK BNPB (Siap Integrasi Phase 2)",
			Code:            "inarisk_bnpb",
			SourceType:      "government_gis",
			UpdatedAtSource: "Arsip BNPB",
			Resolution:      "Skala 1:50.000",
			CoverageArea:    "Seluruh Indonesia",
			AccuracyLevel:   "Tinggi (Indeks Bahaya)",
			Limitations:     "Skor risiko banjir dan longsor saat ini berlabel SIMULASI DEMO; integrasi WMS/REST InaRISK dijadwalkan pada Phase 2.",
			APIStatus:       "planned",
			SourceURL:       urlPtr("https://inarisk.bnpb.go.id"),
		},
		{
			Name:            "BMKG Gempa & Cuaca (Siap Integrasi Phase 2)",
			Code:            "bmkg",
			SourceType:      "government_gis",
			UpdatedAtSource: "Real-time API",
			Resolution:      "Titik Stasiun / Episenter",
			CoverageArea:    "Seluruh Indonesia",
			AccuracyLevel:   "Resmi Pemerintah",
			Limitations:     "Integrasi API publik BMKG untuk riwayat gempa aktif & cuaca dijadwalkan pada Phase 2.",
			APIStatus:       "planned",
			SourceURL:       urlPtr("https://data.bmkg.go.id"),
		},
		{
			Name:            "Google Maps Platform (Siap Lisensi)",
			Code:            "google_maps",
			SourceType:      "government_gis",
			UpdatedAtSource: "Berkelanjutan",
			Resolution:      "Sub-meter (Satellite & Street View)",
			CoverageArea:    "Global / Indonesia",
			AccuracyLevel:   "Sangat Tinggi",
			Limitations:     "Membutuhkan Google Maps API Key aktif sesuai lisensi untuk menampilkan Street View dan citra resmi Google Earth.",
			APIStatus:       "planned",
			SourceURL:       urlPtr("https://developers.google.com/maps"),
		},
	}

	result := make(map[string]int64, len(defs))
	for _, d := range defs {
		src := d
		if err := model.Create(ctx, &src); err != nil {
			return nil, err
		}
		result[src.Code] = src.ID
	}

	return result, nil
}
