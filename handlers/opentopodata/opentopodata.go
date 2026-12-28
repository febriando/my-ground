package opentopodata

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

type QueryParams struct {
	DEMType string `json:"demtype"`
	Refresh string `json:"refresh"`
}

func Show(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().
		With("location").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}
	if property.Location == nil {
		return web.Abort(404)
	}

	var q QueryParams
	_ = r.QueryInto(&q)
	refresh := q.Refresh == "1" || q.Refresh == "true"
	apiKey := services.From(r).OpenTopographyAPIKey

	report := actions.FetchOpenTopography(
		r,
		property.Location.Latitude,
		property.Location.Longitude,
		q.DEMType,
		apiKey,
		refresh,
	)
	return web.JSON(report)
}
