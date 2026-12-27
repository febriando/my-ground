package account

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	favs, err := model.Query[models.Favorite]().
		WhereEq("user_id", user.ID).
		With("property", "property.images", "property.location", "property.risk", "property.source").
		Latest("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	favorites := make([]models.Property, 0, len(favs))
	for _, f := range favs {
		if f.Property != nil {
			favorites = append(favorites, *f.Property)
		}
	}

	myListings := []models.Property{}
	if user.CanSell() {
		myListings, err = model.Query[models.Property]().
			WhereEq("user_id", user.ID).
			With("images", "location", "risk", "source").
			Latest("id").
			Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	return inertia.Render("Account/Index", inertia.Props{
		"favorites":  favorites,
		"myListings": myListings,
	})
}
