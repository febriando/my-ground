package nearbyproperties

import (
	"cmp"
	"math"
	"slices"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type QueryParams struct {
	RadiusKm float64 `json:"radius_km"`
}

type NearbyItem struct {
	Property   models.Property `json:"property"`
	DistanceKm float64         `json:"distance_km"`
	Engine     string          `json:"engine"`
}

func Index(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().With("location").FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}
	if property.Location == nil {
		return web.JSON(map[string]any{"engine": "none", "items": []NearbyItem{}})
	}

	var q QueryParams
	_ = r.QueryInto(&q)
	radiusKm := q.RadiusKm
	if radiusKm <= 0 || radiusKm > 500 {
		radiusKm = 25
	}

	if db.From(r).Dialect() == db.Postgres {
		items, err := queryPostGIS(r, property.ID, property.Location.Latitude, property.Location.Longitude, radiusKm)
		if err == nil {
			return web.JSON(map[string]any{
				"engine":    "postgis",
				"radius_km": radiusKm,
				"items":     items,
			})
		}
	}

	items, err := queryHaversine(r, property.ID, property.Location.Latitude, property.Location.Longitude, radiusKm)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"engine":    "haversine_sqlite_fallback",
		"radius_km": radiusKm,
		"items":     items,
	})
}

func queryPostGIS(r *web.Request, excludeID int64, lat, lng, radiusKm float64) ([]NearbyItem, error) {
	type spatialRow struct {
		PropertyID int64   `db:"property_id"`
		DistKm     float64 `db:"dist_km"`
	}
	rows, err := db.Select[spatialRow](r, `
		SELECT property_id,
		       ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography) / 1000.0 AS dist_km
		FROM property_locations
		WHERE property_id != ?
		  AND geom IS NOT NULL
		  AND ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)
		ORDER BY dist_km ASC
		LIMIT 6
	`, lng, lat, excludeID, lng, lat, radiusKm*1000.0)
	if err != nil {
		return nil, err
	}

	items := make([]NearbyItem, 0, len(rows))
	for _, row := range rows {
		p, err := model.Query[models.Property]().With("images", "location", "risk").Find(r, row.PropertyID)
		if err != nil {
			continue
		}
		items = append(items, NearbyItem{
			Property:   p,
			DistanceKm: math.Round(row.DistKm*100) / 100,
			Engine:     "postgis",
		})
	}
	return items, nil
}

func queryHaversine(r *web.Request, excludeID int64, lat, lng, radiusKm float64) ([]NearbyItem, error) {
	all, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		Where("id", "!=", excludeID).
		With("images", "location", "risk").
		Get(r)
	if err != nil {
		return nil, err
	}

	items := make([]NearbyItem, 0)
	for _, p := range all {
		if p.Location == nil {
			continue
		}
		dist := haversineKm(lat, lng, p.Location.Latitude, p.Location.Longitude)
		if dist <= radiusKm {
			items = append(items, NearbyItem{
				Property:   p,
				DistanceKm: math.Round(dist*100) / 100,
				Engine:     "haversine_sqlite_fallback",
			})
		}
	}

	slices.SortFunc(items, func(a, b NearbyItem) int {
		return cmp.Compare(a.DistanceKm, b.DistanceKm)
	})
	if len(items) > 6 {
		items = items[:6]
	}
	return items, nil
}

func haversineKm(lat1, lng1, lat2, lng2 float64) float64 {
	const r = 6371.0
	dLat := (lat2 - lat1) * math.Pi / 180.0
	dLng := (lng2 - lng1) * math.Pi / 180.0
	a := math.Sin(dLat/2)*math.Sin(dLat/2) +
		math.Cos(lat1*math.Pi/180.0)*math.Cos(lat2*math.Pi/180.0)*
			math.Sin(dLng/2)*math.Sin(dLng/2)
	return r * 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
}
