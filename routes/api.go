package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/gisdata"
	"app/handlers/livegeodata"
	"app/handlers/nearbyproperties"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)
	route.Get("/properties", gisdata.Index)
	route.Get("/properties/{property}/live-geo", livegeodata.Show)
	route.Get("/properties/{property}/nearby", nearbyproperties.Index)
	route.Get("/sources", gisdata.Sources)
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
