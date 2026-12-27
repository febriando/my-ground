package favorites

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	rows, err := model.Query[models.Favorite]().
		WhereEq("user_id", user.ID).
		With("property", "property.images", "property.location", "property.risk", "property.source").
		Latest("id").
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

	return inertia.Render("Favorites/Index", inertia.Props{
		"properties": items,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}

	exists, err := model.Query[models.Favorite]().
		WhereEq("user_id", user.ID).
		WhereEq("property_id", property.ID).
		Exists(r)
	if err != nil {
		return web.Fail(err)
	}

	if !exists {
		fav := models.Favorite{UserID: user.ID, PropertyID: property.ID}
		if err := model.Create(r, &fav); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "toast", "Properti disimpan ke favorit.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}

	if _, err := model.Query[models.Favorite]().
		WhereEq("user_id", user.ID).
		WhereEq("property_id", property.ID).
		Delete(r); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Properti dihapus dari favorit.")
	return web.Back()
}
