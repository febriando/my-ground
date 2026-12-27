package facebookimports

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type FacebookImportForm struct {
	Title           string  `json:"title"`
	Description     string  `json:"description"`
	TransactionType string  `json:"transaction_type"`
	PropertyType    string  `json:"property_type"`
	Price           int64   `json:"price"`
	LandArea        int64   `json:"land_area"`
	BuildingArea    int64   `json:"building_area"`
	SellerName      string  `json:"seller_name"`
	SellerPhone     string  `json:"seller_phone"`
	ExternalURL     string  `json:"external_url"`
	ImageURL        string  `json:"image_url"`
	Province        string  `json:"province"`
	City            string  `json:"city"`
	District        string  `json:"district"`
	Subdistrict     string  `json:"subdistrict"`
	Address         string  `json:"address"`
	Latitude        float64 `json:"latitude"`
	Longitude       float64 `json:"longitude"`
	Certificate     string  `json:"certificate_status"`
}

func (f *FacebookImportForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Description, rule.Required),
		rule.Field(&f.TransactionType, rule.Required, rule.In("jual", "sewa")),
		rule.Field(&f.PropertyType, rule.Required, rule.In("rumah", "tanah", "ruko", "apartemen", "villa", "gudang", "bangunan")),
		rule.Field(&f.Price, rule.Required, rule.Min(100000)),
		rule.Field(&f.LandArea, rule.Required, rule.Min(1)),
		rule.Field(&f.SellerName, rule.Required),
		rule.Field(&f.SellerPhone, rule.Required),
		rule.Field(&f.ExternalURL, rule.Required),
		rule.Field(&f.Province, rule.Required),
		rule.Field(&f.City, rule.Required),
		rule.Field(&f.District, rule.Required),
		rule.Field(&f.Address, rule.Required),
	)
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[FacebookImportForm]()
	if err != nil {
		return web.Fail(err)
	}

	var srcID *int64
	if src, err := model.Query[models.PropertySource]().WhereEq("code", "facebook_manual").First(r); err == nil {
		srcID = &src.ID
	}

	slug, err := actions.UniquePropertySlug(r, form.Title)
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	ext := strings.TrimSpace(form.ExternalURL)
	cert := form.Certificate
	if cert == "" {
		cert = "SHM"
	}
	sub := form.Subdistrict
	if sub == "" {
		sub = form.District
	}

	p := models.Property{
		UserID:             models.CurrentUser(r).ID,
		SourceID:           srcID,
		Title:              form.Title,
		Slug:               slug,
		Description:        form.Description,
		TransactionType:    form.TransactionType,
		PropertyType:       form.PropertyType,
		Price:              form.Price,
		PriceUnit:          "total",
		LandArea:           form.LandArea,
		BuildingArea:       form.BuildingArea,
		Floors:             1,
		CertificateStatus:  cert,
		RoadAccess:         "jalan_lingkungan",
		RoadWidthM:         6,
		Condition:          "terawat",
		SellerName:         form.SellerName,
		SellerPhone:        form.SellerPhone,
		VerificationStatus: models.VerifyPending,
		ListingStatus:      models.ListingActive,
		IsDemo:             true,
		ExternalURL:        &ext,
		PostedAt:           &now,
		FetchedAt:          &now,
	}
	if err := model.Create(r, &p); err != nil {
		return web.Fail(err)
	}

	imgURL := strings.TrimSpace(form.ImageURL)
	if imgURL == "" {
		imgURL = "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80"
	}
	capText := "Sumber: Facebook (Input Manual Legal)"
	img := models.PropertyImage{
		PropertyID: p.ID,
		URL:        imgURL,
		Caption:    &capText,
		IsPrimary:  true,
		SortOrder:  0,
	}
	if err := model.Create(r, &img); err != nil {
		return web.Fail(err)
	}

	lat, lng := form.Latitude, form.Longitude
	if lat == 0 && lng == 0 {
		lat, lng = 3.5897, 98.6738
	}
	loc := models.PropertyLocation{
		PropertyID:              p.ID,
		Province:                form.Province,
		City:                    form.City,
		District:                form.District,
		Subdistrict:             sub,
		Address:                 form.Address,
		Latitude:                lat,
		Longitude:               lng,
		ElevationM:              24,
		SurroundingAvgElevation: 24.5,
		SlopeDeg:                1.2,
		NearestMainRoadM:        150,
		NearestRiverM:           520,
	}
	if err := model.Create(r, &loc); err != nil {
		return web.Fail(err)
	}

	if err := actions.SeedDefaultAnalysisForProperty(r, &p, &loc, 36, true); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Data Facebook berhasil diimpor secara manual dengan label Belum Diverifikasi.")
	return web.Redirect("/admin")
}
