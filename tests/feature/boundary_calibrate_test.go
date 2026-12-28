package feature_test

import (
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestBoundaryCalibrationAuthorizationAndPersistence(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User, func(u *models.User) { u.Role = models.RoleSeller })
	stranger := client.Create(factories.User, func(u *models.User) { u.Role = models.RoleBuyer })
	prop := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = owner.ID
		p.Slug = "kalibrasi-uji"
		p.LandArea = 150
	})
	_ = model.Create(client.Context(), &models.PropertyLocation{
		PropertyID: prop.ID, Province: "Sumut", City: "Medan", District: "A", Subdistrict: "A",
		Address: "Jl. Uji", Latitude: 3.56, Longitude: 98.63,
	})
	_ = model.Create(client.Context(), &models.PropertyBoundary{
		PropertyID: prop.ID, PolygonGeoJSON: `{"type":"Polygon","coordinates":[[[98.63,3.56],[98.631,3.56],[98.631,3.561],[98.63,3.56]]]}`,
		AreaSqmCalc: 150, AccuracyNote: "Awal", SourceName: "Demo", IsDemo: true,
	})

	payload := map[string]any{
		"latitude":         3.5622,
		"longitude":        98.6355,
		"polygon_geojson":  `{"type":"Polygon","coordinates":[[[98.635,3.562],[98.6352,3.562],[98.6352,3.5622],[98.635,3.5622],[98.635,3.562]]]}`,
		"area_sqm_calc":    490.5,
		"accuracy_note":    "Sesuai pagar fisik",
		"update_land_area": true,
	}

	client.PutJSON("/properti/kalibrasi-uji/kalibrasi", payload).AssertUnauthorized()
	client.ActingAs(&stranger).PutJSON("/properti/kalibrasi-uji/kalibrasi", payload).AssertForbidden()

	client.ActingAs(&owner).PutJSON("/properti/kalibrasi-uji/kalibrasi", payload).AssertRedirect("/")

	client.AssertDatabaseHas("property_boundaries", db.Values{
		"property_id":   prop.ID,
		"area_sqm_calc": 490.5,
		"source_name":   "Kalibrasi Manual di Citra Satelit",
		"is_demo":       false,
	})
	client.AssertDatabaseHas("properties", db.Values{
		"id":        prop.ID,
		"land_area": 491,
	})
}
