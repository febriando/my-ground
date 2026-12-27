package home

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	allActive, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("images", "location", "risk", "source", "boundary").
		Latest("is_featured").
		Latest("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	featured := make([]models.Property, 0, 6)
	citySet := map[string]struct{}{}
	verifiedCount := 0
	for _, p := range allActive {
		if p.Location != nil {
			citySet[p.Location.City] = struct{}{}
		}
		if p.VerificationStatus == models.VerifyVerified {
			verifiedCount++
		}
		if p.IsFeatured && len(featured) < 6 {
			featured = append(featured, p)
		}
	}
	if len(featured) == 0 && len(allActive) > 0 {
		limit := min(6, len(allActive))
		featured = allActive[:limit]
	}

	sources, err := model.Query[models.PropertySource]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Home", inertia.Props{
		"featured": featured,
		"mapItems": allActive,
		"sources":  sources,
		"stats": map[string]int{
			"total_properties": len(allActive),
			"total_cities":     len(citySet),
			"verified_count":   verifiedCount,
			"gis_sources":      len(sources),
		},
	})
}
