package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
)

type FloodModelResult struct {
	Score     int64
	Category  string
	BasinRisk bool
	SlopeDeg  float64
	Note      string
}

// ComputeIndicativeFloodRisk calculates a transparent DEM-based indicative score.
// This is NOT an official BNPB/BPBD flood certification.
func ComputeIndicativeFloodRisk(elevM, surroundingAvgM float64, profile []ElevationPoint, nearestRiverM, drainageDistM int64) FloodModelResult {
	var score float64 = 18

	// Absolute elevation factor (low coastal/alluvial plain increases risk).
	switch {
	case elevM < 5:
		score += 42
	case elevM < 12:
		score += 30
	case elevM < 25:
		score += 18
	case elevM < 60:
		score += 8
	default:
		score -= 4
	}

	// Relative basin factor vs surrounding 200m transect.
	diff := elevM - surroundingAvgM
	basin := diff < -1.2
	if diff < -3.0 {
		score += 22
	} else if diff < -1.2 {
		score += 12
	} else if diff > 2.0 {
		score -= 8
	}

	// River proximity factor.
	switch {
	case nearestRiverM > 0 && nearestRiverM < 250:
		score += 18
	case nearestRiverM > 0 && nearestRiverM < 500:
		score += 10
	case nearestRiverM > 0 && nearestRiverM < 850:
		score += 4
	}

	if drainageDistM > 60 {
		score += 6
	}

	// Estimate slope angle from elevation profile span.
	slopeDeg := 1.2
	if len(profile) >= 2 {
		first := profile[0]
		last := profile[len(profile)-1]
		runM := math.Abs(float64(last.DistanceM - first.DistanceM))
		if runM > 0 {
			maxDiff := 0.0
			for i := 1; i < len(profile); i++ {
				d := math.Abs(profile[i].ElevationM - profile[i-1].ElevationM)
				step := math.Abs(float64(profile[i].DistanceM - profile[i-1].DistanceM))
				if step > 0 {
					ang := math.Atan(d/step) * (180.0 / math.Pi)
					if ang > maxDiff {
						maxDiff = ang
					}
				}
			}
			slopeDeg = round1(maxDiff)
		}
	}

	finalScore := int64(math.Round(math.Max(5, math.Min(95, score))))
	note := "Model Indikatif Berbasis Elevasi DEM (bukan sertifikasi resmi BNPB/BPBD)."
	return FloodModelResult{
		Score:     finalScore,
		Category:  models.FloodCategory(finalScore),
		BasinRisk: basin,
		SlopeDeg:  slopeDeg,
		Note:      note,
	}
}

func SyncPropertyLiveGeo(ctx context.Context, prop *models.Property, refresh bool) (LiveGeoReport, error) {
	if prop.Location == nil {
		loc, err := model.Query[models.PropertyLocation]().WhereEq("property_id", prop.ID).First(ctx)
		if err != nil {
			return LiveGeoReport{}, fmt.Errorf("load location: %w", err)
		}
		prop.Location = &loc
	}

	report := FetchLiveGeoReport(ctx, prop.Location.Latitude, prop.Location.Longitude, refresh)
	now := date.Now(ctx)

	var risk models.EnvironmentalRisk
	hasRisk := false
	if existing, err := model.Query[models.EnvironmentalRisk]().WhereEq("property_id", prop.ID).First(ctx); err == nil {
		risk = existing
		hasRisk = true
	}

	sources := make([]string, 0, 4)

	if report.Elevation.Source.Status == "live" {
		prop.Location.ElevationM = report.Elevation.PropertyElevM
		prop.Location.SurroundingAvgElevation = report.Elevation.SurroundingAvgM

		drainDist := int64(45)
		if hasRisk {
			drainDist = risk.DrainageDistanceM
		}
		fm := ComputeIndicativeFloodRisk(
			report.Elevation.PropertyElevM,
			report.Elevation.SurroundingAvgM,
			report.Elevation.Profile,
			prop.Location.NearestRiverM,
			drainDist,
		)
		prop.Location.SlopeDeg = fm.SlopeDeg
		if err := model.Save(ctx, prop.Location); err != nil {
			return report, fmt.Errorf("save synced location: %w", err)
		}

		if hasRisk {
			risk.FloodScore = fm.Score
			risk.FloodCategory = fm.Category
			risk.BasinRisk = fm.BasinRisk
			if raw, err := json.Marshal(report.Elevation.Profile); err == nil {
				risk.ElevationProfileJSON = string(raw)
			}
			risk.GeoDataMode = "hybrid_dem"
			risk.GeoSyncedAt = &now
			risk.IsDemo = false
			elevRel := "setara dengan lingkungan sekitar"
			if report.Elevation.DiffM < -1.0 {
				elevRel = "lebih rendah dibandingkan lingkungan sekitar (waspada cekungan)"
			} else if report.Elevation.DiffM > 1.0 {
				elevRel = "lebih tinggi dibandingkan lingkungan sekitar"
			}
			risk.AISummary = fmt.Sprintf(
				"Evaluasi berbasis elevasi Copernicus DEM 90m: properti berada pada %.1f mdpl (%s, selisih %+.1f m dari rata-rata radius 200 m). Skor banjir indikatif: %d/100 (%s). Jarak ke jalan utama ±%d m dan ke sungai ±%d m. Verifikasi lapangan drainase, riwayat BPBD, dan legalitas BPN tetap wajib dilakukan.",
				report.Elevation.PropertyElevM, elevRel, report.Elevation.DiffM, fm.Score, fm.Category, prop.Location.NearestMainRoadM, prop.Location.NearestRiverM,
			)
		}
		sources = append(sources, "Open-Meteo Elevation (DEM 90m)")
	}

	if hasRisk && report.AirQuality.Source.Status == "live" && report.AirQuality.USAQI != nil {
		aqiVal := int64(math.Round(*report.AirQuality.USAQI))
		risk.AirQualityIndex = &aqiVal
		sources = append(sources, "Open-Meteo AQI")
	}

	if hasRisk && report.Earthquakes.Source.Status == "live" && report.Earthquakes.Latest != nil {
		sources = append(sources, "BMKG TEWS")
	}

	if hasRisk && len(sources) > 0 {
		risk.DataSource = fmt.Sprintf("Hybrid Live (%s) + Model Indikatif DEM", strings.Join(sources, ", "))
		if err := model.Save(ctx, &risk); err != nil {
			return report, fmt.Errorf("save synced risk: %w", err)
		}
		prop.Risk = &risk
	}

	// Replace amenities only when real OSM Overpass returned results.
	if report.Amenities.Source.Status == "live" && len(report.Amenities.Items) > 0 {
		_, _ = model.Query[models.PropertyAmenity]().WhereEq("property_id", prop.ID).Delete(ctx)
		for _, item := range report.Amenities.Items {
			a := models.PropertyAmenity{
				PropertyID:   prop.ID,
				Category:     item.Category,
				Name:         item.Name,
				DistanceM:    item.DistanceM,
				Latitude:     item.Latitude,
				Longitude:    item.Longitude,
				DriveMinutes: item.DriveMinutes,
			}
			_ = model.Create(ctx, &a)
		}
	}

	return report, nil
}
