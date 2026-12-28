package properties

import (
	"cmp"
	"slices"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/services"
)

type FilterQuery struct {
	Q               string `json:"q"`
	TransactionType string `json:"transaction_type"`
	PropertyType    string `json:"property_type"`
	Province        string `json:"province"`
	City            string `json:"city"`
	District        string `json:"district"`
	Subdistrict     string `json:"subdistrict"`
	Certificate     string `json:"certificate"`
	RoadAccess      string `json:"road_access"`
	FloodRisk       string `json:"flood_risk"`
	PriceMin        int64  `json:"price_min"`
	PriceMax        int64  `json:"price_max"`
	LandMin         int64  `json:"land_min"`
	BuildingMin     int64  `json:"building_min"`
	FacilityMaxM    int64  `json:"facility_max_m"`
	Sort            string `json:"sort"`
}

type PropertyInput struct {
	Title             string  `json:"title"`
	Description       string  `json:"description"`
	TransactionType   string  `json:"transaction_type"`
	PropertyType      string  `json:"property_type"`
	Price             int64   `json:"price"`
	PriceUnit         string  `json:"price_unit"`
	LandArea          int64   `json:"land_area"`
	BuildingArea      int64   `json:"building_area"`
	Bedrooms          int64   `json:"bedrooms"`
	Bathrooms         int64   `json:"bathrooms"`
	Floors            int64   `json:"floors"`
	Carport           int64   `json:"carport"`
	CertificateStatus string  `json:"certificate_status"`
	RoadAccess        string  `json:"road_access"`
	RoadWidthM        float64 `json:"road_width_m"`
	Facing            *string `json:"facing"`
	ElectricityVA     int64   `json:"electricity_va"`
	WaterSource       *string `json:"water_source"`
	YearBuilt         *int64  `json:"year_built"`
	Condition         string  `json:"condition"`
	VideoURL          *string `json:"video_url"`
	SellerName        string  `json:"seller_name"`
	SellerPhone       string  `json:"seller_phone"`
	ImageURL          string  `json:"image_url"`
	Province          string  `json:"province"`
	City              string  `json:"city"`
	District          string  `json:"district"`
	Subdistrict       string  `json:"subdistrict"`
	Address           string  `json:"address"`
	Latitude          float64 `json:"latitude"`
	Longitude         float64 `json:"longitude"`
	ElevationM        float64 `json:"elevation_m"`
	NearestMainRoadM  int64   `json:"nearest_main_road_m"`
	NearestRiverM     int64   `json:"nearest_river_m"`
	RiverName         *string `json:"river_name"`
	FloodScore        int64   `json:"flood_score"`
	BoundaryGeoJSON   *string `json:"boundary_geojson"`
}

func (f *PropertyInput) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(200)),
		rule.Field(&f.Description, rule.Required),
		rule.Field(&f.TransactionType, rule.Required, rule.In("jual", "sewa")),
		rule.Field(&f.PropertyType, rule.Required, rule.In("rumah", "tanah", "ruko", "apartemen", "villa", "gudang", "bangunan")),
		rule.Field(&f.Price, rule.Required, rule.Min(100000)),
		rule.Field(&f.LandArea, rule.Required, rule.Min(1)),
		rule.Field(&f.CertificateStatus, rule.Required, rule.In("SHM", "HGB", "SHSRS", "AJB", "Girik", "PPJB")),
		rule.Field(&f.Province, rule.Required),
		rule.Field(&f.City, rule.Required),
		rule.Field(&f.District, rule.Required),
		rule.Field(&f.Subdistrict, rule.Required),
		rule.Field(&f.Address, rule.Required),
		rule.Field(&f.SellerName, rule.Required),
		rule.Field(&f.SellerPhone, rule.Required),
		rule.Field(&f.Latitude, rule.Between(-11.5, 6.5)),
		rule.Field(&f.Longitude, rule.Between(94.5, 141.5)),
	)
}

func Index(r *web.Request) *web.Response {
	var filters FilterQuery
	if err := r.QueryInto(&filters); err != nil {
		return web.Fail(err)
	}

	all, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		With("images", "location", "risk", "source", "amenities", "boundary").
		Latest("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	provinces := uniqueLocations(all, func(l *models.PropertyLocation) string { return l.Province })
	cities := uniqueLocations(all, func(l *models.PropertyLocation) string { return l.City })
	districts := uniqueLocations(all, func(l *models.PropertyLocation) string { return l.District })
	subdistricts := uniqueLocations(all, func(l *models.PropertyLocation) string { return l.Subdistrict })

	filtered := filterProperties(all, filters)
	sortProperties(filtered, filters.Sort)

	return inertia.Render("Properties/Index", inertia.Props{
		"properties": filtered,
		"filters":    filters,
		"totalCount": len(filtered),
		"options": map[string][]string{
			"provinces":    provinces,
			"cities":       cities,
			"districts":    districts,
			"subdistricts": subdistricts,
		},
	})
}

func Show(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().
		With("images", "location", "boundary", "amenities", "risk", "flood_scenarios", "historical_floods", "prices", "source").
		FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}

	property.ViewsCount++
	_ = model.Save(r, &property)

	similar, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		Where("id", "!=", property.ID).
		WhereEq("property_type", property.PropertyType).
		With("images", "location", "risk", "source").
		Limit(3).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	valuation, err := actions.ComputeValuation(r, &property)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Properties/Show", inertia.Props{
		"property":     property,
		"similar":      similar,
		"valuation":    valuation,
		"aiConfigured": services.From(r).AIConfigured,
	})
}

func Create(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireSeller()); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Properties/Form", inertia.Props{
		"mode": "create",
	})
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireSeller()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PropertyInput]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	slug, err := actions.UniquePropertySlug(r, form.Title)
	if err != nil {
		return web.Fail(err)
	}

	priceUnit := form.PriceUnit
	if priceUnit == "" {
		priceUnit = "total"
		if form.TransactionType == "sewa" {
			priceUnit = "per_tahun"
		}
	}
	roadAccess := form.RoadAccess
	if roadAccess == "" {
		roadAccess = "jalan_lingkungan"
	}
	condition := form.Condition
	if condition == "" {
		condition = "terawat"
	}

	wa := strings.ReplaceAll(strings.TrimPrefix(form.SellerPhone, "+"), " ", "")
	if strings.HasPrefix(wa, "0") {
		wa = "62" + wa[1:]
	}

	verifyStatus := models.VerifyPending
	if user.IsAdmin() {
		verifyStatus = models.VerifyVerified
	}

	p := models.Property{
		UserID:             user.ID,
		Title:              form.Title,
		Slug:               slug,
		Description:        form.Description,
		TransactionType:    form.TransactionType,
		PropertyType:       form.PropertyType,
		Price:              form.Price,
		PriceUnit:          priceUnit,
		LandArea:           form.LandArea,
		BuildingArea:       form.BuildingArea,
		Bedrooms:           form.Bedrooms,
		Bathrooms:          form.Bathrooms,
		Floors:             max(1, form.Floors),
		Carport:            form.Carport,
		CertificateStatus:  form.CertificateStatus,
		RoadAccess:         roadAccess,
		RoadWidthM:         form.RoadWidthM,
		Facing:             form.Facing,
		ElectricityVA:      form.ElectricityVA,
		WaterSource:        form.WaterSource,
		YearBuilt:          form.YearBuilt,
		Condition:          condition,
		VideoURL:           form.VideoURL,
		SellerName:         form.SellerName,
		SellerPhone:        form.SellerPhone,
		SellerWhatsapp:     &wa,
		VerificationStatus: verifyStatus,
		ListingStatus:      models.ListingActive,
		IsDemo:             true,
	}
	if err := model.Create(r, &p); err != nil {
		return web.Fail(err)
	}

	imgURL := strings.TrimSpace(form.ImageURL)
	if imgURL == "" {
		imgURL = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80"
	}
	imgCap := "Foto Utama Properti"
	img := models.PropertyImage{
		PropertyID: p.ID,
		URL:        imgURL,
		Caption:    &imgCap,
		IsPrimary:  true,
		SortOrder:  0,
	}
	if err := model.Create(r, &img); err != nil {
		return web.Fail(err)
	}

	elev := form.ElevationM
	if elev == 0 {
		elev = 25
	}
	loc := models.PropertyLocation{
		PropertyID:              p.ID,
		Province:                form.Province,
		City:                    form.City,
		District:                form.District,
		Subdistrict:             form.Subdistrict,
		Address:                 form.Address,
		Latitude:                form.Latitude,
		Longitude:               form.Longitude,
		ElevationM:              elev,
		SurroundingAvgElevation: elev - 0.8,
		SlopeDeg:                1.5,
		NearestMainRoadM:        max(10, form.NearestMainRoadM),
		NearestRiverM:           max(100, form.NearestRiverM),
		RiverName:               form.RiverName,
	}
	if err := model.Create(r, &loc); err != nil {
		return web.Fail(err)
	}

	if err := actions.SeedDefaultAnalysisForProperty(r, &p, &loc, form.FloodScore, true); err != nil {
		return web.Fail(err)
	}

	if form.BoundaryGeoJSON != nil && strings.TrimSpace(*form.BoundaryGeoJSON) != "" {
		existing, err := model.Query[models.PropertyBoundary]().WhereEq("property_id", p.ID).First(r)
		if err == nil {
			existing.PolygonGeoJSON = *form.BoundaryGeoJSON
			existing.SourceName = "Input Manual Polygon Pemilik"
			_ = model.Save(r, &existing)
		}
	}

	inertia.Flash(r, "toast", "Properti berhasil ditambahkan dan analisis awal (SIMULASI DEMO) telah dibuat.")
	return web.RedirectRoute("properties.show", &p)
}

func Edit(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().With("images", "location", "boundary", "risk").FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.UpdateProperty(&property)); err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Properties/Form", inertia.Props{
		"mode":     "edit",
		"property": property,
	})
}

func Update(r *web.Request) *web.Response {
	property, err := model.Query[models.Property]().With("location", "boundary", "risk").FromRoute(r)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.UpdateProperty(&property)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[PropertyInput]()
	if err != nil {
		return web.Fail(err)
	}

	property.Title = form.Title
	property.Description = form.Description
	property.TransactionType = form.TransactionType
	property.PropertyType = form.PropertyType
	property.Price = form.Price
	property.LandArea = form.LandArea
	property.BuildingArea = form.BuildingArea
	property.Bedrooms = form.Bedrooms
	property.Bathrooms = form.Bathrooms
	property.Floors = max(1, form.Floors)
	property.Carport = form.Carport
	property.CertificateStatus = form.CertificateStatus
	if form.RoadAccess != "" {
		property.RoadAccess = form.RoadAccess
	}
	property.RoadWidthM = form.RoadWidthM
	property.Facing = form.Facing
	property.ElectricityVA = form.ElectricityVA
	property.WaterSource = form.WaterSource
	property.YearBuilt = form.YearBuilt
	if form.Condition != "" {
		property.Condition = form.Condition
	}
	property.VideoURL = form.VideoURL
	property.SellerName = form.SellerName
	property.SellerPhone = form.SellerPhone

	if err := model.Save(r, &property); err != nil {
		return web.Fail(err)
	}

	if property.Location != nil {
		property.Location.Province = form.Province
		property.Location.City = form.City
		property.Location.District = form.District
		property.Location.Subdistrict = form.Subdistrict
		property.Location.Address = form.Address
		property.Location.Latitude = form.Latitude
		property.Location.Longitude = form.Longitude
		property.Location.ElevationM = form.ElevationM
		property.Location.NearestMainRoadM = form.NearestMainRoadM
		property.Location.NearestRiverM = form.NearestRiverM
		property.Location.RiverName = form.RiverName
		if err := model.Save(r, property.Location); err != nil {
			return web.Fail(err)
		}
	}

	if form.BoundaryGeoJSON != nil && strings.TrimSpace(*form.BoundaryGeoJSON) != "" && property.Boundary != nil {
		property.Boundary.PolygonGeoJSON = *form.BoundaryGeoJSON
		_ = model.Save(r, property.Boundary)
	}

	inertia.Flash(r, "toast", "Data properti berhasil diperbarui.")
	return web.RedirectRoute("properties.show", &property)
}

func Destroy(r *web.Request) *web.Response {
	property, err := model.FromRoute[models.Property](r)
	if err != nil {
		return web.Fail(err)
	}
	if err := auth.Authorize(r, models.DeleteProperty(&property)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &property); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Properti berhasil dihapus.")
	return web.Redirect("/admin")
}

func filterProperties(items []models.Property, f FilterQuery) []models.Property {
	q := strings.ToLower(strings.TrimSpace(f.Q))
	out := make([]models.Property, 0, len(items))

	for _, p := range items {
		if f.TransactionType != "" && p.TransactionType != f.TransactionType {
			continue
		}
		if f.PropertyType != "" && p.PropertyType != f.PropertyType {
			continue
		}
		if f.Certificate != "" && p.CertificateStatus != f.Certificate {
			continue
		}
		if f.RoadAccess != "" && p.RoadAccess != f.RoadAccess {
			continue
		}
		if f.PriceMin > 0 && p.Price < f.PriceMin {
			continue
		}
		if f.PriceMax > 0 && p.Price > f.PriceMax {
			continue
		}
		if f.LandMin > 0 && p.LandArea < f.LandMin {
			continue
		}
		if f.BuildingMin > 0 && p.BuildingArea < f.BuildingMin {
			continue
		}

		if p.Location != nil {
			if f.Province != "" && !strings.EqualFold(p.Location.Province, f.Province) {
				continue
			}
			if f.City != "" && !strings.EqualFold(p.Location.City, f.City) {
				continue
			}
			if f.District != "" && !strings.EqualFold(p.Location.District, f.District) {
				continue
			}
			if f.Subdistrict != "" && !strings.EqualFold(p.Location.Subdistrict, f.Subdistrict) {
				continue
			}
		} else if f.Province != "" || f.City != "" || f.District != "" || f.Subdistrict != "" {
			continue
		}

		if f.FloodRisk != "" {
			if p.Risk == nil {
				continue
			}
			score := p.Risk.FloodScore
			match := false
			switch f.FloodRisk {
			case "sangat_rendah":
				match = score <= 20
			case "rendah":
				match = score <= 40
			case "sedang":
				match = score >= 41 && score <= 60
			case "tinggi":
				match = score >= 61
			}
			if !match {
				continue
			}
		}

		if f.FacilityMaxM > 0 {
			hasNear := false
			for _, a := range p.Amenities {
				if a.DistanceM <= f.FacilityMaxM {
					hasNear = true
					break
				}
			}
			if !hasNear {
				continue
			}
		}

		if q != "" {
			hay := strings.ToLower(p.Title + " " + p.Description + " " + p.PropertyType)
			if p.Location != nil {
				hay += " " + strings.ToLower(p.Location.Province+" "+p.Location.City+" "+p.Location.District+" "+p.Location.Subdistrict+" "+p.Location.Address)
			}
			if !strings.Contains(hay, q) {
				continue
			}
		}

		out = append(out, p)
	}

	return out
}

func sortProperties(items []models.Property, sortBy string) {
	switch sortBy {
	case "price_asc":
		slices.SortFunc(items, func(a, b models.Property) int { return cmp.Compare(a.Price, b.Price) })
	case "price_desc":
		slices.SortFunc(items, func(a, b models.Property) int { return cmp.Compare(b.Price, a.Price) })
	case "land_desc":
		slices.SortFunc(items, func(a, b models.Property) int { return cmp.Compare(b.LandArea, a.LandArea) })
	case "flood_asc":
		slices.SortFunc(items, func(a, b models.Property) int {
			sa, sb := int64(100), int64(100)
			if a.Risk != nil {
				sa = a.Risk.FloodScore
			}
			if b.Risk != nil {
				sb = b.Risk.FloodScore
			}
			return cmp.Compare(sa, sb)
		})
	default:
		slices.SortFunc(items, func(a, b models.Property) int { return cmp.Compare(b.ID, a.ID) })
	}
}

func uniqueLocations(items []models.Property, pick func(*models.PropertyLocation) string) []string {
	seen := map[string]struct{}{}
	out := make([]string, 0)
	for _, p := range items {
		if p.Location == nil {
			continue
		}
		v := strings.TrimSpace(pick(p.Location))
		if v == "" {
			continue
		}
		if _, ok := seen[v]; !ok {
			seen[v] = struct{}{}
			out = append(out, v)
		}
	}
	slices.Sort(out)
	return out
}
