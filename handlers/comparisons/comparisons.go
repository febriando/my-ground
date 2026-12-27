package comparisons

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	rows, err := queryCurrent(r).
		With("property", "property.images", "property.location", "property.risk", "property.amenities", "property.source").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	items := make([]models.Property, 0, len(rows))
	for _, row := range rows {
		if row.Property != nil {
			items = append(items, *row.Property)
		}
	}

	return inertia.Render("Compare/Index", inertia.Props{
		"properties": items,
	})
}

func Store(r *web.Request) *web.Response {
	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}

	rows, err := queryCurrent(r).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	for _, existing := range rows {
		if existing.PropertyID == property.ID {
			inertia.Flash(r, "toast", "Properti sudah ada di daftar perbandingan.")
			return web.Back()
		}
	}

	if len(rows) >= 3 {
		inertia.Flash(r, "toast", "Maksimal 3 properti dapat dibandingkan secara bersamaan.")
		return web.Back()
	}

	entry := models.PropertyComparison{PropertyID: property.ID}
	if user := models.CurrentUser(r); user != nil {
		entry.UserID = &user.ID
	} else {
		sid := r.Session().ID()
		entry.SessionKey = &sid
	}

	if err := model.Create(r, &entry); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Properti ditambahkan ke perbandingan.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}

	if _, err := queryCurrent(r).WhereEq("property_id", property.ID).Delete(r); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Properti dihapus dari perbandingan.")
	return web.Back()
}

func queryCurrent(r *web.Request) *model.Builder[models.PropertyComparison] {
	if user := models.CurrentUser(r); user != nil {
		return model.Query[models.PropertyComparison]().WhereEq("user_id", user.ID)
	}
	return model.Query[models.PropertyComparison]().WhereEq("session_key", r.Session().ID())
}
