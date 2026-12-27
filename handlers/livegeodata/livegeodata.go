package livegeodata

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type QueryParams struct {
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

	report := actions.FetchLiveGeoReport(r, property.Location.Latitude, property.Location.Longitude, refresh)
	return web.JSON(report)
}
