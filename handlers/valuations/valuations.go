package valuations

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Show(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().
		With("location", "risk").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	report, err := actions.ComputeValuation(r, &property)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(report)
}
