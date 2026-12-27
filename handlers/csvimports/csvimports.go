package csvimports

import (
	"encoding/csv"
	"fmt"
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type CSVImportForm struct {
	CSVData string `json:"csv_data"`
}

func (f *CSVImportForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CSVData, rule.Required),
	)
}

func Show(r *web.Request) *web.Response {
	sample := strings.Join([]string{
		"title,transaction_type,property_type,price,land_area,building_area,certificate_status,province,city,district,subdistrict,address,latitude,longitude,seller_name,seller_phone,external_url",
		"\"Rumah Demo Impor CSV Medan\",jual,rumah,1250000000,140,120,SHM,\"Sumatera Utara\",Medan,\"Medan Johor\",\"Pangkalan Masyhur\",\"Jl. Karya Wisata No. 10\",3.5382,98.6684,\"Agen Lokal\",081260004444,\"https://www.facebook.com/marketplace/item/contoh\"",
	}, "\n")

	res := web.Text(sample)
	res.Header.Set("Content-Type", "text/csv; charset=utf-8")
	res.Header.Set("Content-Disposition", `attachment; filename="smart-property-template.csv"`)
	return res
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[CSVImportForm]()
	if err != nil {
		return web.Fail(err)
	}

	reader := csv.NewReader(strings.NewReader(strings.TrimSpace(form.CSVData)))
	rows, err := reader.ReadAll()
	if err != nil || len(rows) < 2 {
		return web.Invalid("csv_data", "Format CSV tidak valid atau tidak memiliki baris data.")
	}

	header := map[string]int{}
	for i, col := range rows[0] {
		header[strings.ToLower(strings.TrimSpace(col))] = i
	}
	get := func(row []string, key, fallback string) string {
		if idx, ok := header[key]; ok && idx < len(row) {
			v := strings.TrimSpace(row[idx])
			if v != "" {
				return v
			}
		}
		return fallback
	}

	var srcID *int64
	if src, err := model.Query[models.PropertySource]().WhereEq("code", "facebook_manual").First(r); err == nil {
		srcID = &src.ID
	}

	imported := 0
	for _, row := range rows[1:] {
		title := get(row, "title", "")
		if title == "" {
			continue
		}
		price, _ := strconv.ParseInt(get(row, "price", "1000000000"), 10, 64)
		land, _ := strconv.ParseInt(get(row, "land_area", "100"), 10, 64)
		bld, _ := strconv.ParseInt(get(row, "building_area", "0"), 10, 64)
		lat, _ := strconv.ParseFloat(get(row, "latitude", "3.5897"), 64)
		lng, _ := strconv.ParseFloat(get(row, "longitude", "98.6738"), 64)

		slug, err := actions.UniquePropertySlug(r, title)
		if err != nil {
			continue
		}
		ext := get(row, "external_url", "")
		var extPtr *string
		if ext != "" {
			extPtr = &ext
		}

		p := models.Property{
			UserID:             models.CurrentUser(r).ID,
			SourceID:           srcID,
			Title:              title,
			Slug:               slug,
			Description:        fmt.Sprintf("Data impor CSV manual untuk %s. Wajib verifikasi lapangan dan legalitas.", title),
			TransactionType:    get(row, "transaction_type", "jual"),
			PropertyType:       get(row, "property_type", "rumah"),
			Price:              max(1000000, price),
			PriceUnit:          "total",
			LandArea:           max(1, land),
			BuildingArea:       max(0, bld),
			Floors:             1,
			CertificateStatus:  get(row, "certificate_status", "SHM"),
			RoadAccess:         "jalan_lingkungan",
			RoadWidthM:         6,
			Condition:          "terawat",
			SellerName:         get(row, "seller_name", "Input CSV"),
			SellerPhone:        get(row, "seller_phone", "081200000000"),
			VerificationStatus: models.VerifyPending,
			ListingStatus:      models.ListingActive,
			IsDemo:             true,
			ExternalURL:        extPtr,
		}
		if err := model.Create(r, &p); err != nil {
			continue
		}

		img := models.PropertyImage{
			PropertyID: p.ID,
			URL:        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
			IsPrimary:  true,
		}
		_ = model.Create(r, &img)

		loc := models.PropertyLocation{
			PropertyID:              p.ID,
			Province:                get(row, "province", "Sumatera Utara"),
			City:                    get(row, "city", "Medan"),
			District:                get(row, "district", "Medan Kota"),
			Subdistrict:             get(row, "subdistrict", "Pusat"),
			Address:                 get(row, "address", title),
			Latitude:                lat,
			Longitude:               lng,
			ElevationM:              24,
			SurroundingAvgElevation: 24,
			NearestMainRoadM:        150,
			NearestRiverM:           500,
		}
		if err := model.Create(r, &loc); err == nil {
			_ = actions.SeedDefaultAnalysisForProperty(r, &p, &loc, 32, true)
		}
		imported++
	}

	inertia.Flash(r, "toast", fmt.Sprintf("%d properti berhasil diimpor dari CSV (Belum Diverifikasi).", imported))
	return web.Redirect("/admin")
}
