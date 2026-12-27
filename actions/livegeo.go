package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type SourceStatus struct {
	Name      string `json:"name"`
	URL       string `json:"url"`
	Status    string `json:"status"`
	Message   string `json:"message,omitempty"`
	UpdatedAt string `json:"updated_at"`
}

type LiveElevation struct {
	Source          SourceStatus     `json:"source"`
	PropertyElevM   float64          `json:"property_elevation_m"`
	SurroundingAvgM float64          `json:"surrounding_avg_m"`
	DiffM           float64          `json:"diff_m"`
	PositionLabel   string           `json:"position_label"`
	Profile         []ElevationPoint `json:"profile"`
}

type LiveAirQuality struct {
	Source   SourceStatus `json:"source"`
	USAQI    *float64     `json:"us_aqi"`
	PM25     *float64     `json:"pm2_5"`
	PM10     *float64     `json:"pm10"`
	Category string       `json:"category"`
	Time     string       `json:"time"`
}

type LiveQuake struct {
	Tanggal    string  `json:"tanggal"`
	Jam        string  `json:"jam"`
	DateTime   string  `json:"date_time"`
	Magnitude  string  `json:"magnitude"`
	Kedalaman  string  `json:"kedalaman"`
	Wilayah    string  `json:"wilayah"`
	Potensi    string  `json:"potensi"`
	Latitude   float64 `json:"latitude"`
	Longitude  float64 `json:"longitude"`
	DistanceKm float64 `json:"distance_km"`
}

type LiveEarthquakes struct {
	Source SourceStatus `json:"source"`
	Latest *LiveQuake   `json:"latest"`
	Recent []LiveQuake  `json:"recent"`
}

type LiveAmenity struct {
	Category     string  `json:"category"`
	Name         string  `json:"name"`
	DistanceM    int64   `json:"distance_m"`
	DriveMinutes int64   `json:"drive_minutes"`
	Latitude     float64 `json:"latitude"`
	Longitude    float64 `json:"longitude"`
}

type LiveAmenities struct {
	Source  SourceStatus  `json:"source"`
	RadiusM int64         `json:"radius_m"`
	Items   []LiveAmenity `json:"items"`
}

type LiveGeoReport struct {
	Latitude    float64         `json:"latitude"`
	Longitude   float64         `json:"longitude"`
	FetchedAt   string          `json:"fetched_at"`
	Elevation   LiveElevation   `json:"elevation"`
	AirQuality  LiveAirQuality  `json:"air_quality"`
	Earthquakes LiveEarthquakes `json:"earthquakes"`
	Amenities   LiveAmenities   `json:"amenities"`
}

type LiveGeoEndpoints struct {
	ElevationURL  string
	AirQualityURL string
	BMKGLatestURL string
	BMKGFeltURL   string
	OverpassURL   string
}

var DefaultLiveGeoEndpoints = LiveGeoEndpoints{
	ElevationURL:  "https://api.open-meteo.com/v1/elevation",
	AirQualityURL: "https://air-quality-api.open-meteo.com/v1/air-quality",
	BMKGLatestURL: "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json",
	BMKGFeltURL:   "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json",
	OverpassURL:   "https://overpass-api.de/api/interpreter",
}

type cacheEntry struct {
	report    LiveGeoReport
	expiresAt time.Time
}

var (
	liveCacheMu sync.RWMutex
	liveCache   = map[string]cacheEntry{}
	liveTTL     = 15 * time.Minute
)

func FetchLiveGeoReport(ctx context.Context, lat, lng float64, refresh bool) LiveGeoReport {
	key := fmt.Sprintf("%.4f,%.4f", lat, lng)
	if !refresh {
		liveCacheMu.RLock()
		if entry, ok := liveCache[key]; ok && time.Now().Before(entry.expiresAt) {
			liveCacheMu.RUnlock()
			return entry.report
		}
		liveCacheMu.RUnlock()
	}

	report := FetchLiveGeoWithEndpoints(ctx, lat, lng, DefaultLiveGeoEndpoints)

	// Cache only when at least one source succeeded
	if report.Elevation.Source.Status == "live" ||
		report.AirQuality.Source.Status == "live" ||
		report.Earthquakes.Source.Status == "live" ||
		report.Amenities.Source.Status == "live" {
		liveCacheMu.Lock()
		liveCache[key] = cacheEntry{report: report, expiresAt: time.Now().Add(liveTTL)}
		liveCacheMu.Unlock()
	}

	return report
}

func FetchLiveGeoWithEndpoints(ctx context.Context, lat, lng float64, ep LiveGeoEndpoints) LiveGeoReport {
	now := time.Now().UTC().Format(time.RFC3339)
	report := LiveGeoReport{
		Latitude:  lat,
		Longitude: lng,
		FetchedAt: now,
	}

	client := &http.Client{Timeout: 8 * time.Second}
	var wg sync.WaitGroup
	wg.Add(4)

	go func() {
		defer wg.Done()
		report.Elevation = fetchElevation(ctx, client, lat, lng, ep.ElevationURL, now)
	}()

	go func() {
		defer wg.Done()
		report.AirQuality = fetchAirQuality(ctx, client, lat, lng, ep.AirQualityURL, now)
	}()

	go func() {
		defer wg.Done()
		report.Earthquakes = fetchBMKGQuakes(ctx, client, lat, lng, ep.BMKGLatestURL, ep.BMKGFeltURL, now)
	}()

	go func() {
		defer wg.Done()
		report.Amenities = fetchOverpassAmenities(ctx, client, lat, lng, ep.OverpassURL, now)
	}()

	wg.Wait()
	return report
}

func fetchElevation(ctx context.Context, client *http.Client, lat, lng float64, baseURL, now string) LiveElevation {
	res := LiveElevation{
		Source: SourceStatus{
			Name:      "Open-Meteo Elevation (Copernicus DEM 90m)",
			URL:       "https://open-meteo.com/en/docs/elevation-api",
			Status:    "error",
			UpdatedAt: now,
		},
		Profile: []ElevationPoint{},
	}

	cosLat := math.Cos(lat * math.Pi / 180.0)
	if math.Abs(cosLat) < 0.01 {
		cosLat = 0.01
	}
	offsets := []int64{-200, -100, -50, 0, 50, 100, 200}
	lats := make([]string, len(offsets))
	lngs := make([]string, len(offsets))
	for i, d := range offsets {
		lats[i] = fmt.Sprintf("%.6f", lat)
		lngs[i] = fmt.Sprintf("%.6f", lng+(float64(d)/(111320.0*cosLat)))
	}

	endpoint := fmt.Sprintf("%s?latitude=%s&longitude=%s", baseURL, strings.Join(lats, ","), strings.Join(lngs, ","))
	body, err := doGET(ctx, client, endpoint)
	if err != nil {
		res.Source.Message = err.Error()
		return res
	}

	var parsed struct {
		Elevation []float64 `json:"elevation"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil || len(parsed.Elevation) != len(offsets) {
		res.Source.Message = "Respon elevasi tidak valid."
		return res
	}

	propElev := parsed.Elevation[3]
	var sumSurrounding float64
	profile := make([]ElevationPoint, 0, len(offsets))
	for i, d := range offsets {
		val := round1(parsed.Elevation[i])
		if d != 0 {
			sumSurrounding += val
		}
		label := fmt.Sprintf("%+dm", d)
		if d == 0 {
			label = "Lokasi"
		}
		profile = append(profile, ElevationPoint{
			DistanceM:  d,
			ElevationM: val,
			Label:      label,
		})
	}

	avg := round1(sumSurrounding / float64(len(offsets)-1))
	diff := round1(propElev - avg)
	pos := "Setara dengan lingkungan sekitar"
	if diff < -1.0 {
		pos = "Lebih rendah dari lingkungan sekitar"
	} else if diff > 1.0 {
		pos = "Lebih tinggi dari lingkungan sekitar"
	}

	res.Source.Status = "live"
	res.PropertyElevM = round1(propElev)
	res.SurroundingAvgM = avg
	res.DiffM = diff
	res.PositionLabel = pos
	res.Profile = profile
	return res
}

func fetchAirQuality(ctx context.Context, client *http.Client, lat, lng float64, baseURL, now string) LiveAirQuality {
	res := LiveAirQuality{
		Source: SourceStatus{
			Name:      "Open-Meteo Air Quality API",
			URL:       "https://open-meteo.com/en/docs/air-quality-api",
			Status:    "error",
			UpdatedAt: now,
		},
	}

	endpoint := fmt.Sprintf("%s?latitude=%.6f&longitude=%.6f&current=us_aqi,pm2_5,pm10", baseURL, lat, lng)
	body, err := doGET(ctx, client, endpoint)
	if err != nil {
		res.Source.Message = err.Error()
		return res
	}

	var parsed struct {
		Current struct {
			Time  string   `json:"time"`
			USAQI *float64 `json:"us_aqi"`
			PM25  *float64 `json:"pm2_5"`
			PM10  *float64 `json:"pm10"`
		} `json:"current"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		res.Source.Message = "Respon kualitas udara tidak valid."
		return res
	}

	res.Source.Status = "live"
	res.Time = parsed.Current.Time
	res.USAQI = parsed.Current.USAQI
	res.PM25 = parsed.Current.PM25
	res.PM10 = parsed.Current.PM10
	if parsed.Current.USAQI != nil {
		res.Category = aqiCategory(*parsed.Current.USAQI)
	}
	return res
}

func fetchBMKGQuakes(ctx context.Context, client *http.Client, lat, lng float64, latestURL, feltURL, now string) LiveEarthquakes {
	res := LiveEarthquakes{
		Source: SourceStatus{
			Name:      "BMKG Data Terbuka (TEWS Resmi)",
			URL:       "https://data.bmkg.go.id",
			Status:    "error",
			UpdatedAt: now,
		},
		Recent: []LiveQuake{},
	}

	type bmkgGempa struct {
		Tanggal     string `json:"Tanggal"`
		Jam         string `json:"Jam"`
		DateTime    string `json:"DateTime"`
		Coordinates string `json:"Coordinates"`
		Magnitude   string `json:"Magnitude"`
		Kedalaman   string `json:"Kedalaman"`
		Wilayah     string `json:"Wilayah"`
		Potensi     string `json:"Potensi"`
	}

	toLive := func(g bmkgGempa) LiveQuake {
		qLat, qLng := parseCoordPair(g.Coordinates)
		dist := 0.0
		if qLat != 0 || qLng != 0 {
			dist = round1(haversineKm(lat, lng, qLat, qLng))
		}
		return LiveQuake{
			Tanggal:    g.Tanggal,
			Jam:        g.Jam,
			DateTime:   g.DateTime,
			Magnitude:  g.Magnitude,
			Kedalaman:  g.Kedalaman,
			Wilayah:    g.Wilayah,
			Potensi:    g.Potensi,
			Latitude:   qLat,
			Longitude:  qLng,
			DistanceKm: dist,
		}
	}

	if body, err := doGET(ctx, client, latestURL); err == nil {
		var parsed struct {
			Infogempa struct {
				Gempa bmkgGempa `json:"gempa"`
			} `json:"Infogempa"`
		}
		if json.Unmarshal(body, &parsed) == nil && parsed.Infogempa.Gempa.Wilayah != "" {
			q := toLive(parsed.Infogempa.Gempa)
			res.Latest = &q
			res.Source.Status = "live"
		}
	} else {
		res.Source.Message = err.Error()
	}

	if body, err := doGET(ctx, client, feltURL); err == nil {
		var parsed struct {
			Infogempa struct {
				Gempa []bmkgGempa `json:"gempa"`
			} `json:"Infogempa"`
		}
		if json.Unmarshal(body, &parsed) == nil && len(parsed.Infogempa.Gempa) > 0 {
			items := make([]LiveQuake, 0, min(len(parsed.Infogempa.Gempa), 8))
			for i, g := range parsed.Infogempa.Gempa {
				if i >= 8 {
					break
				}
				items = append(items, toLive(g))
			}
			sort.Slice(items, func(i, j int) bool {
				return items[i].DistanceKm < items[j].DistanceKm
			})
			res.Recent = items
			res.Source.Status = "live"
			res.Source.Message = ""
		}
	}

	return res
}

func fetchOverpassAmenities(ctx context.Context, client *http.Client, lat, lng float64, baseURL, now string) LiveAmenities {
	const radiusM = 2000
	res := LiveAmenities{
		Source: SourceStatus{
			Name:      "OpenStreetMap Overpass API",
			URL:       "https://www.openstreetmap.org",
			Status:    "error",
			UpdatedAt: now,
		},
		RadiusM: radiusM,
		Items:   []LiveAmenity{},
	}

	query := fmt.Sprintf(`[out:json][timeout:6];(
node["amenity"~"^(school|hospital|clinic|marketplace|place_of_worship|fuel|bus_station)$"](around:%d,%.6f,%.6f);
node["shop"="mall"](around:%d,%.6f,%.6f);
node["railway"="station"](around:%d,%.6f,%.6f);
);out body 40;`, radiusM, lat, lng, radiusM, lat, lng, radiusM, lat, lng)

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, baseURL, strings.NewReader("data="+url.QueryEscape(query)))
	if err != nil {
		res.Source.Message = err.Error()
		return res
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("User-Agent", "SmartProperty-GIS-App/1.0")

	resp, err := client.Do(req)
	if err != nil {
		res.Source.Message = err.Error()
		return res
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		res.Source.Message = fmt.Sprintf("HTTP %d dari Overpass API", resp.StatusCode)
		return res
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		res.Source.Message = err.Error()
		return res
	}

	var parsed struct {
		Elements []struct {
			Lat  float64           `json:"lat"`
			Lon  float64           `json:"lon"`
			Tags map[string]string `json:"tags"`
		} `json:"elements"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		res.Source.Message = "Respon Overpass tidak valid."
		return res
	}

	items := make([]LiveAmenity, 0, len(parsed.Elements))
	for _, el := range parsed.Elements {
		name := strings.TrimSpace(el.Tags["name"])
		if name == "" {
			continue
		}
		cat := mapOSMCategory(el.Tags)
		distM := int64(math.Round(haversineKm(lat, lng, el.Lat, el.Lon) * 1000))
		driveMin := max(1, int64(math.Round(float64(distM)/350.0)))
		items = append(items, LiveAmenity{
			Category:     cat,
			Name:         name,
			DistanceM:    distM,
			DriveMinutes: driveMin,
			Latitude:     el.Lat,
			Longitude:    el.Lon,
		})
	}
	sort.Slice(items, func(i, j int) bool {
		return items[i].DistanceM < items[j].DistanceM
	})
	if len(items) > 16 {
		items = items[:16]
	}

	res.Source.Status = "live"
	res.Items = items
	return res
}

func doGET(ctx context.Context, client *http.Client, endpoint string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "SmartProperty-GIS-App/1.0")
	resp, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, 2<<20))
}

func mapOSMCategory(tags map[string]string) string {
	switch tags["amenity"] {
	case "school":
		return "sekolah"
	case "hospital", "clinic":
		return "rumah_sakit"
	case "marketplace":
		return "pasar"
	case "place_of_worship":
		return "tempat_ibadah"
	case "fuel":
		return "spbu"
	case "bus_station":
		return "terminal"
	}
	if tags["shop"] == "mall" {
		return "mall"
	}
	if tags["railway"] == "station" {
		return "stasiun"
	}
	return "fasilitas"
}

func aqiCategory(aqi float64) string {
	switch {
	case aqi <= 50:
		return "Baik"
	case aqi <= 100:
		return "Sedang"
	case aqi <= 150:
		return "Tidak Sehat (Sensitif)"
	case aqi <= 200:
		return "Tidak Sehat"
	default:
		return "Sangat Tidak Sehat"
	}
}

func parseCoordPair(s string) (float64, float64) {
	parts := strings.Split(s, ",")
	if len(parts) != 2 {
		return 0, 0
	}
	lat, err1 := strconv.ParseFloat(strings.TrimSpace(parts[0]), 64)
	lng, err2 := strconv.ParseFloat(strings.TrimSpace(parts[1]), 64)
	if err1 != nil || err2 != nil {
		return 0, 0
	}
	return lat, lng
}

func haversineKm(lat1, lng1, lat2, lng2 float64) float64 {
	const earthRadiusKm = 6371.0
	dLat := (lat2 - lat1) * math.Pi / 180.0
	dLng := (lng2 - lng1) * math.Pi / 180.0
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*math.Pi/180.0)*math.Cos(lat2*math.Pi/180.0)*
			math.Sin(dLng/2)*math.Sin(dLng/2)
	return earthRadiusKm * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}
