package metaimports

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	svc := services.From(r)
	res, err := actions.SyncAuthorizedMetaPage(r, models.CurrentUser(r).ID, svc.MetaAccessToken, svc.MetaPageID)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", res.Message)
	return web.Back()
}
