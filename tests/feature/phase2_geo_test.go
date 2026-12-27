package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/model"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestComputeIndicativeFloodRisk(t *testing.T) {
	lowBasin := actions.ComputeIndicativeFloodRisk(3.2, 7.0, []actions.ElevationPoint{
		{DistanceM: -200, ElevationM: 7.0},
		{DistanceM: 0, ElevationM: 3.2},
		{DistanceM: 200, ElevationM: 6.8},
	}, 180, 90)
	if lowBasin.Score < 70 || !lowBasin.BasinRisk {
		t.Fatalf("expected high risk basin, got %+v", lowBasin)
	}

	highland := actions.ComputeIndicativeFloodRisk(920, 905, []actions.ElevationPoint{
		{DistanceM: -200, ElevationM: 895},
		{DistanceM: 0, ElevationM: 920},
		{DistanceM: 200, ElevationM: 910},
	}, 1200, 20)
	if highland.Score > 25 || highland.BasinRisk {
		t.Fatalf("expected very low highland risk, got %+v", highland)
	}
}

func TestNearbySpatialAPIAndAdminGeoSyncGuard(t *testing.T) {
	client := tests.New(t)
	seller := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleSeller
	})
	buyer := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleBuyer
	})

	p1 := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "pusat-medan"
	})
	p2 := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "dekat-medan"
	})
	p3 := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "jauh-bali"
	})

	locs := []models.PropertyLocation{
		{PropertyID: p1.ID, Province: "Sumut", City: "Medan", District: "A", Subdistrict: "A", Address: "A", Latitude: 3.5897, Longitude: 98.6738},
		{PropertyID: p2.ID, Province: "Sumut", City: "Medan", District: "B", Subdistrict: "B", Address: "B", Latitude: 3.5950, Longitude: 98.6800},
		{PropertyID: p3.ID, Province: "Bali", City: "Gianyar", District: "Ubud", Subdistrict: "Sayan", Address: "C", Latitude: -8.5082, Longitude: 115.2491},
	}
	for i := range locs {
		if err := model.Create(client.Context(), &locs[i]); err != nil {
			t.Fatal(err)
		}
	}

	res := client.GetJSON("/api/properties/pusat-medan/nearby?radius_km=10")
	res.AssertOK()
	res.AssertJSONPath("engine", "haversine_sqlite_fallback")

	client.Post("/admin/geo-sync/pusat-medan", url.Values{}).AssertRedirect("/masuk")
	client.ActingAs(&buyer).Post("/admin/geo-sync/pusat-medan", url.Values{}).AssertForbidden()
}
