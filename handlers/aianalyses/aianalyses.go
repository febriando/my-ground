package aianalyses

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

func Store(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().
		With("location", "risk").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	svc := services.From(r)
	result, err := actions.RunPropertyAIAnalysis(r, &property, svc.AIConfigured)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(result)
}
