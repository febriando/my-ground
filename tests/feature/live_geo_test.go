package feature_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"app/actions"
)

func TestFetchLiveGeoParsesAllPublicSources(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/elevation":
			_, _ = w.Write([]byte(`{"elevation":[30.0,30.5,31.0,28.0,30.0,31.5,32.0]}`))
		case "/air":
			_, _ = w.Write([]byte(`{"current":{"time":"2026-12-28T06:00","us_aqi":55,"pm2_5":14.2,"pm10":24.8}}`))
		case "/bmkg-latest":
			_, _ = w.Write([]byte(`{"Infogempa":{"gempa":{"Tanggal":"28 Des 2026","Jam":"05:10:00 WIB","Coordinates":"3.50,98.60","Magnitude":"4.5","Kedalaman":"10 km","Wilayah":"10 km Barat Daya Medan","Potensi":"Tidak berpotensi tsunami"}}}`))
		case "/bmkg-felt":
			_, _ = w.Write([]byte(`{"Infogempa":{"gempa":[{"Tanggal":"28 Des 2026","Jam":"05:10:00 WIB","Coordinates":"3.50,98.60","Magnitude":"4.5","Kedalaman":"10 km","Wilayah":"Medan"}]}}`))
		case "/overpass":
			_, _ = w.Write([]byte(`{"elements":[{"lat":3.564,"lon":98.637,"tags":{"amenity":"school","name":"SMA Negeri Uji"}},{"lat":3.566,"lon":98.638,"tags":{"amenity":"hospital","name":"RS Uji Medan"}}]}`))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	report := actions.FetchLiveGeoWithEndpoints(context.Background(), 3.5628, 98.6366, actions.LiveGeoEndpoints{
		ElevationURL:  srv.URL + "/elevation",
		AirQualityURL: srv.URL + "/air",
		BMKGLatestURL: srv.URL + "/bmkg-latest",
		BMKGFeltURL:   srv.URL + "/bmkg-felt",
		OverpassURL:   srv.URL + "/overpass",
	})

	if report.Elevation.Source.Status != "live" || report.Elevation.PropertyElevM != 28.0 {
		t.Fatalf("expected live elevation 28.0, got %+v", report.Elevation)
	}
	if report.AirQuality.Source.Status != "live" || report.AirQuality.Category != "Sedang" {
		t.Fatalf("expected live AQI Sedang, got %+v", report.AirQuality)
	}
	if report.Earthquakes.Source.Status != "live" || report.Earthquakes.Latest == nil || report.Earthquakes.Latest.Magnitude != "4.5" {
		t.Fatalf("expected live BMKG quake 4.5, got %+v", report.Earthquakes)
	}
	if report.Amenities.Source.Status != "live" || len(report.Amenities.Items) != 2 {
		t.Fatalf("expected 2 live OSM amenities, got %+v", report.Amenities)
	}
}
