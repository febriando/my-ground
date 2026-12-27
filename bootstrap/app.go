package bootstrap

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/postgres"
	"go.laravel.com/db/sqlite"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models"
	"app/resources"
	"app/routes"
	"app/services"
)

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Web.Append(auth.Session[models.User]{})

			m.Web.Append(inertia.Middleware{
				Share:     share,
				ErrorPage: "Error",
			})
		},
		Views: resources.Views,

		Drivers:    []db.Driver{postgres.Driver, sqlite.Driver},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	user := models.CurrentUser(r)

	favIDs := []int64{}
	cmpIDs := []int64{}

	if user != nil {
		favs, err := model.Query[models.Favorite]().WhereEq("user_id", user.ID).Get(r)
		if err == nil {
			for _, f := range favs {
				favIDs = append(favIDs, f.PropertyID)
			}
		}

		cmps, err := model.Query[models.PropertyComparison]().WhereEq("user_id", user.ID).Get(r)
		if err == nil {
			for _, c := range cmps {
				cmpIDs = append(cmpIDs, c.PropertyID)
			}
		}
	} else {
		sessionID := r.Session().ID()
		if sessionID != "" {
			cmps, err := model.Query[models.PropertyComparison]().WhereEq("session_key", sessionID).Get(r)
			if err == nil {
				for _, c := range cmps {
					cmpIDs = append(cmpIDs, c.PropertyID)
				}
			}
		}
	}

	return inertia.Props{
		"name":        config.From(r).App.Name,
		"status":      r.Session().Get("status"),
		"auth":        map[string]any{"user": user},
		"favoriteIds": favIDs,
		"compareIds":  cmpIDs,
	}, nil
}
