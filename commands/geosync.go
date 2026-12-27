package commands

import (
	"context"
	"fmt"

	"go.laravel.com/console"
	"go.laravel.com/model"

	"app/actions"
	"app/models"
)

type GeoSync struct{}

func (*GeoSync) Name() string        { return "geo:sync" }
func (*GeoSync) Description() string { return "Sync real DEM elevation, AQI, BMKG earthquakes, and OSM POIs for active properties" }

func (*GeoSync) Run(ctx context.Context, c *console.Console) error {
	properties, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("location").
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return err
	}

	c.Line(fmt.Sprintf("Sinkronisasi data GIS publik untuk %d properti...", len(properties)))

	synced := 0
	for i := range properties {
		p := &properties[i]
		report, err := actions.SyncPropertyLiveGeo(ctx, p, true)
		if err != nil {
			c.Line(fmt.Sprintf("[ERR] %s: %v", p.Slug, err))
			continue
		}
		synced++
		elevText := "gagal"
		if report.Elevation.Source.Status == "live" {
			elevText = fmt.Sprintf("%.1f mdpl", report.Elevation.PropertyElevM)
		}
		poiText := fmt.Sprintf("%d POI", len(report.Amenities.Items))
		if report.Amenities.Source.Status != "live" {
			poiText = "POI gagal"
		}
		c.Line(fmt.Sprintf("[OK] %s | Elevasi: %s | %s", p.Slug, elevText, poiText))
	}

	c.Line(fmt.Sprintf("Selesai: %d/%d properti diproses.", synced, len(properties)))
	return nil
}
