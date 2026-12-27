package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestMarketplaceAndDetailFlow(t *testing.T) {
	client := tests.New(t)
	seller := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleSeller
	})
	prop := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Title = "Rumah Uji Medan"
		p.Slug = "rumah-uji-medan"
		p.Price = 1500000000
		p.LandArea = 200
		p.CertificateStatus = "SHM"
	})

	loc := models.PropertyLocation{
		PropertyID:              prop.ID,
		Province:                "Sumatera Utara",
		City:                    "Medan",
		District:                "Medan Selayang",
		Subdistrict:             "Tanjung Sari",
		Address:                 "Jl. Setiabudi No. 1",
		Latitude:                3.5628,
		Longitude:               98.6366,
		ElevationM:              30,
		SurroundingAvgElevation: 28,
		NearestMainRoadM:        150,
		NearestRiverM:           600,
	}
	if err := model.Create(client.Context(), &loc); err != nil {
		t.Fatal(err)
	}

	client.Get("/properti?city=Medan&certificate=SHM&price_min=1000000000").
		AssertOK().
		AssertInertia("Properties/Index").
		AssertProp("totalCount", 1)

	client.Get("/properti?price_min=2000000000").
		AssertOK().
		AssertInertia("Properties/Index").
		AssertProp("totalCount", 0)

	client.Get("/properti/rumah-uji-medan").
		AssertOK().
		AssertInertia("Properties/Show")

	client.Get("/peta").
		AssertOK().
		AssertInertia("Map/Index").
		AssertProp("initialMode", "2d")

	client.Get("/peta?mode=3d").
		AssertOK().
		AssertInertia("Map/Index").
		AssertProp("initialMode", "3d")
}

func TestAdminRoutesRequireAdminRole(t *testing.T) {
	client := tests.New(t)
	buyer := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleBuyer
	})
	admin := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleAdmin
	})

	client.Get("/admin").AssertRedirect("/masuk")
	client.ActingAs(&buyer).Get("/admin").AssertForbidden()
	client.ActingAs(&admin).Get("/admin").AssertOK().AssertInertia("Admin/Index")
}

func TestFacebookManualImportAndVerification(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleAdmin
	})

	src := models.PropertySource{
		Name:            "Facebook Manual",
		Code:            "facebook_manual",
		SourceType:      "facebook",
		UpdatedAtSource: "2026-12-28",
		Resolution:      "Per Post",
		CoverageArea:    "Nasional",
		AccuracyLevel:   "Belum Diverifikasi",
		Limitations:     "Manual only",
		APIStatus:       "manual_only",
	}
	if err := model.Create(client.Context(), &src); err != nil {
		t.Fatal(err)
	}

	res := client.ActingAs(&admin).Post("/admin/impor-facebook", url.Values{
		"title":              {"Rumah Facebook Demo Medan"},
		"description":        {"Listing manual dari grup properti."},
		"transaction_type":   {"jual"},
		"property_type":      {"rumah"},
		"price":              {"950000000"},
		"land_area":          {"130"},
		"building_area":      {"90"},
		"certificate_status": {"SHM"},
		"seller_name":        {"Penjual FB"},
		"seller_phone":       {"081234567890"},
		"external_url":       {"https://www.facebook.com/marketplace/item/123"},
		"province":           {"Sumatera Utara"},
		"city":               {"Medan"},
		"district":           {"Medan Kota"},
		"subdistrict":        {"Pusat"},
		"address":            {"Jl. Contoh No. 99"},
	})
	res.AssertRedirect("/admin")

	client.AssertDatabaseHas("properties", db.Values{
		"title":               "Rumah Facebook Demo Medan",
		"verification_status": models.VerifyPending,
		"source_id":           src.ID,
	})

	imported, err := model.Query[models.Property]().WhereEq("title", "Rumah Facebook Demo Medan").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&admin).Post("/admin/verifikasi/"+imported.Slug, url.Values{
		"status": {models.VerifyVerified},
		"notes":  {"Dokumen awal telah diperiksa."},
	})

	client.AssertDatabaseHas("properties", db.Values{
		"id":                  imported.ID,
		"verification_status": models.VerifyVerified,
	})
}

func TestComparisonEnforcesMaxThreeProperties(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleBuyer
	})
	props := client.CreateMany(4, factories.Property.For(user))

	for i := 0; i < 4; i++ {
		client.ActingAs(&user).Post("/bandingkan/"+props[i].Slug, url.Values{})
	}

	client.AssertDatabaseCount("property_comparisons", 3)
}
