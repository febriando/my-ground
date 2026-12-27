package mapview

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type FocusQuery struct {
	Focus string `query:"focus"`
	City  string `query:"city"`
}

func Index(r *web.Request) *web.Response {
	var q FocusQuery
	_ = r.QueryInto(&q)

	properties, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("images", "location", "boundary", "risk", "amenities", "flood_scenarios", "source").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Map/Index", inertia.Props{
		"properties": properties,
		"focusSlug":  q.Focus,
		"filterCity": q.City,
	})
}
