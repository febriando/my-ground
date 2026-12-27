package geosyncs

import (
	"fmt"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	property, err := model.Query[models.Property]().
		With("location", "risk").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	report, err := actions.SyncPropertyLiveGeo(r, &property, true)
	if err != nil {
		return web.Fail(err)
	}

	liveCount := 0
	if report.Elevation.Source.Status == "live" {
		liveCount++
	}
	if report.AirQuality.Source.Status == "live" {
		liveCount++
	}
	if report.Earthquakes.Source.Status == "live" {
		liveCount++
	}
	if report.Amenities.Source.Status == "live" {
		liveCount++
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Sinkronisasi GIS selesai (%d/4 sumber live berhasil disimpan ke database).", liveCount))
	return web.Back()
}
