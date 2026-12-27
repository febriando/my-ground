package gisdata

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	items, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("location", "risk", "boundary", "source").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"demo":       true,
		"properties": items,
	})
}

func Sources(r *web.Request) *web.Response {
	sources, err := model.Query[models.PropertySource]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"sources": sources,
	})
}
