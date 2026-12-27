package verifications

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type VerifyForm struct {
	Status string  `json:"status"`
	Notes  *string `json:"notes"`
}

func (f *VerifyForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Status, rule.Required, rule.In(models.VerifyVerified, models.VerifyPending, models.VerifyRejected)),
	)
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[VerifyForm]()
	if err != nil {
		return web.Fail(err)
	}

	prev := property.VerificationStatus
	property.VerificationStatus = form.Status
	if err := model.Save(r, &property); err != nil {
		return web.Fail(err)
	}

	logEntry := models.VerificationLog{
		PropertyID:     property.ID,
		AdminID:        models.CurrentUser(r).ID,
		PreviousStatus: prev,
		NewStatus:      form.Status,
		Notes:          form.Notes,
	}
	if err := model.Create(r, &logEntry); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Status verifikasi properti berhasil diperbarui.")
	return web.Back()
}
