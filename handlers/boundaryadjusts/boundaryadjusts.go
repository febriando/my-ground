package boundaryadjusts

import (
	"fmt"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type CalibrateForm struct {
	Latitude       float64 `json:"latitude"`
	Longitude      float64 `json:"longitude"`
	PolygonGeoJSON string  `json:"polygon_geojson"`
	AreaSqmCalc    float64 `json:"area_sqm_calc"`
	AccuracyNote   string  `json:"accuracy_note"`
	UpdateLandArea bool    `json:"update_land_area"`
}

func (f *CalibrateForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Latitude, rule.Between(-11.5, 6.5)),
		rule.Field(&f.Longitude, rule.Between(94.5, 141.5)),
		rule.Field(&f.PolygonGeoJSON, rule.Required),
		rule.Field(&f.AreaSqmCalc, rule.Min(1)),
	)
}

func Update(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().
		With("location", "boundary").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.UpdateProperty(&property)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[CalibrateForm]()
	if err != nil {
		return web.Fail(err)
	}

	wkt := fmt.Sprintf("POINT(%.6f %.6f)", form.Longitude, form.Latitude)
	if property.Location != nil {
		property.Location.Latitude = form.Latitude
		property.Location.Longitude = form.Longitude
		property.Location.GeomWKT = &wkt
		if err := model.Save(r, property.Location); err != nil {
			return web.Fail(err)
		}
		if db.From(r).Dialect() == db.Postgres {
			_, _ = db.Exec(r, `UPDATE property_locations SET geom = ST_SetSRID(ST_MakePoint(?, ?), 4326) WHERE property_id = ?`,
				form.Longitude, form.Latitude, property.ID)
		}
	}

	note := strings.TrimSpace(form.AccuracyNote)
	if note == "" {
		note = "Batas bidang dikalibrasi manual di atas citra satelit (tetap verifikasi ke BPN untuk akurasi sertifikat)."
	}

	if property.Boundary != nil {
		property.Boundary.PolygonGeoJSON = form.PolygonGeoJSON
		property.Boundary.AreaSqmCalc = form.AreaSqmCalc
		property.Boundary.AccuracyNote = note
		property.Boundary.SourceName = "Kalibrasi Manual di Citra Satelit"
		property.Boundary.IsDemo = false
		if err := model.Save(r, property.Boundary); err != nil {
			return web.Fail(err)
		}
	} else {
		b := models.PropertyBoundary{
			PropertyID:     property.ID,
			PolygonGeoJSON: form.PolygonGeoJSON,
			AreaSqmCalc:    form.AreaSqmCalc,
			AccuracyNote:   note,
			SourceName:     "Kalibrasi Manual di Citra Satelit",
			IsDemo:         false,
		}
		if err := model.Create(r, &b); err != nil {
			return web.Fail(err)
		}
	}

	if form.UpdateLandArea && form.AreaSqmCalc >= 1 {
		property.LandArea = int64(form.AreaSqmCalc + 0.5)
		if err := model.Save(r, &property); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Kalibrasi bidang & koordinat berhasil disimpan (≈ %.0f m²).", form.AreaSqmCalc))
	return web.Back()
}
