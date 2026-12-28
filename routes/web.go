package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/account"
	"app/handlers/admin"
	"app/handlers/boundaryadjusts"
	"app/handlers/comparisons"
	"app/handlers/csvimports"
	"app/handlers/facebookimports"
	"app/handlers/favorites"
	"app/handlers/geosyncs"
	"app/handlers/home"
	"app/handlers/mapview"
	"app/handlers/metaimports"
	"app/handlers/properties"
	"app/handlers/registrations"
	"app/handlers/sessions"
	"app/handlers/verifications"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", home.Show).Name("home")
	route.Get("/peta", mapview.Index).Name("map.index")

	route.Get("/properti", properties.Index).Name("properties.index")
	route.Middleware(auth.Authenticate{}).Group(func(authRoute *routing.Router) {
		authRoute.Get("/properti/buat", properties.Create).Name("properties.create")
		authRoute.Post("/properti", properties.Store).Name("properties.store")
		authRoute.Get("/properti/{property}/edit", properties.Edit).Name("properties.edit")
		authRoute.Put("/properti/{property}", properties.Update).Name("properties.update")
		authRoute.Put("/properti/{property}/kalibrasi", boundaryadjusts.Update).Name("properties.calibrate")
		authRoute.Delete("/properti/{property}", properties.Destroy).Name("properties.destroy")

		authRoute.Get("/favorit", favorites.Index).Name("favorites.index")
		authRoute.Post("/favorit/{property}", favorites.Store).Name("favorites.store")
		authRoute.Delete("/favorit/{property}", favorites.Destroy).Name("favorites.destroy")

		authRoute.Get("/akun", account.Index).Name("account.index")

		authRoute.Get("/admin", admin.Index).Name("admin.index")
		authRoute.Post("/admin/verifikasi/{property}", verifications.Store).Name("admin.verify")
		authRoute.Post("/admin/geo-sync/{property}", geosyncs.Store).Name("admin.geosync")
		authRoute.Post("/admin/meta-sync", metaimports.Store).Name("admin.meta.sync")
		authRoute.Post("/admin/impor-facebook", facebookimports.Store).Name("admin.facebook.store")
		authRoute.Get("/admin/impor-csv/template", csvimports.Show).Name("admin.csv.template")
		authRoute.Post("/admin/impor-csv", csvimports.Store).Name("admin.csv.store")
	})

	route.Get("/properti/{property}", properties.Show).Name("properties.show")

	route.Get("/bandingkan", comparisons.Index).Name("compare.index")
	route.Post("/bandingkan/{property}", comparisons.Store).Name("compare.store")
	route.Delete("/bandingkan/{property}", comparisons.Destroy).Name("compare.destroy")

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(guest *routing.Router) {
		guest.Get("/masuk", sessions.Create).Name("login")
		guest.Post("/masuk", sessions.Store).Name("login.store")
		guest.Get("/daftar", registrations.Create).Name("register")
		guest.Post("/daftar", registrations.Store).Name("register.store")
	})
	route.Post("/keluar", sessions.Destroy).Name("logout")

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
