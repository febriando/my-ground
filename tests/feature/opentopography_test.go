package feature_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"app/actions"
	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
	"go.laravel.com/model"
)

func TestOpenTopographyAAIGridParser(t *testing.T) {
	sampleGrid := `ncols         5
nrows         5
xllcorner     107.62
yllcorner     -6.87
cellsize      0.0002777778
NODATA_value  -9999
900 910 920 930 940
905 915 925 935 945
910 920 930 940 950
915 925 935 945 955
920 930 940 950 960`

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Query().Get("demtype") != "COP30" || r.URL.Query().Get("outputFormat") != "AAIGrid" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		_, _ = w.Write([]byte(sampleGrid))
	}))
	defer srv.Close()

	report := actions.FetchOpenTopographyFromURL(context.Background(), srv.URL, -6.8624, 107.6285, "COP30", "test-key")
	if report.Status != "live" {
		t.Fatalf("expected live status, got %+v", report)
	}
	if report.CenterElevM != 930 || report.MinElevM != 900 || report.MaxElevM != 960 {
		t.Fatalf("unexpected elevation stats: %+v", report)
	}
	if report.SlopeDeg <= 0 || len(report.Grid) != 5 || len(report.EWProfile) == 0 {
		t.Fatalf("expected positive slope, grid, and profile: %+v", report)
	}
}

func TestOpenTopographyEndpointReturnsNotConfiguredWithoutKey(t *testing.T) {
	client := tests.New(t)
	seller := client.Create(factories.User, func(u *models.User) { u.Role = models.RoleSeller })
	prop := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "dago-test"
	})
	_ = model.Create(client.Context(), &models.PropertyLocation{
		PropertyID: prop.ID, Province: "Jabar", City: "Bandung", District: "Cimenyan",
		Subdistrict: "Mekarsaluyu", Address: "Dago", Latitude: -6.8624, Longitude: 107.6285,
	})

	services.From(client.Context()).OpenTopographyAPIKey = ""
	client.GetJSON("/api/properties/dago-test/opentopography").
		AssertOK().
		AssertJSONPath("status", "not_configured")
}
