package mapview

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type FocusQuery struct {
	Focus string `json:"focus"`
	City  string `json:"city"`
	Mode  string `json:"mode"`
}

func Index(r *web.Request) *web.Response {
	var q FocusQuery
	_ = r.QueryInto(&q)

	mode := "2d"
	if q.Mode == "3d" {
		mode = "3d"
	}

	properties, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("images", "location", "boundary", "risk", "amenities", "flood_scenarios", "source").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Map/Index", inertia.Props{
		"properties":  properties,
		"focusSlug":   q.Focus,
		"filterCity":  q.City,
		"initialMode": mode,
	})
}
