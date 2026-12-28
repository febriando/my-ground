package admin

import (
	"cmp"
	"slices"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/services"
)

type RegionStat struct {
	City     string `json:"city"`
	Count    int    `json:"count"`
	AvgPrice int64  `json:"avg_price"`
}

type TypeStat struct {
	Type  string `json:"type"`
	Count int    `json:"count"`
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.RequireAdmin()); err != nil {
		return web.Fail(err)
	}

	properties, err := model.Query[models.Property]().
		With("images", "location", "risk", "source").
		Latest("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	users, err := model.Query[models.User]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	sources, err := model.Query[models.PropertySource]().OrderBy("id").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	logs, err := model.Query[models.VerificationLog]().
		With("property", "admin").
		Latest("id").
		Limit(25).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	activeCount := 0
	pendingCount := 0
	fbCount := 0
	sellerCount := 0

	cityTotals := map[string]int64{}
	cityCounts := map[string]int{}
	typeCounts := map[string]int{}

	for _, p := range properties {
		if p.ListingStatus == models.ListingActive {
			activeCount++
		}
		if p.VerificationStatus == models.VerifyPending {
			pendingCount++
		}
		if p.Source != nil && p.Source.SourceType == "facebook" {
			fbCount++
		}
		typeCounts[p.PropertyType]++
		if p.Location != nil {
			cityCounts[p.Location.City]++
			cityTotals[p.Location.City] += p.Price
		}
	}

	for _, u := range users {
		if u.CanSell() {
			sellerCount++
		}
	}

	regionStats := make([]RegionStat, 0, len(cityCounts))
	for city, cnt := range cityCounts {
		regionStats = append(regionStats, RegionStat{
			City:     city,
			Count:    cnt,
			AvgPrice: cityTotals[city] / int64(cnt),
		})
	}
	slices.SortFunc(regionStats, func(a, b RegionStat) int { return cmp.Compare(b.Count, a.Count) })

	typeStats := make([]TypeStat, 0, len(typeCounts))
	for t, cnt := range typeCounts {
		typeStats = append(typeStats, TypeStat{Type: t, Count: cnt})
	}
	slices.SortFunc(typeStats, func(a, b TypeStat) int { return cmp.Compare(b.Count, a.Count) })

	svc := services.From(r)

	return inertia.Render("Admin/Index", inertia.Props{
		"properties":     properties,
		"users":          users,
		"sources":        sources,
		"logs":           logs,
		"regionStats":    regionStats,
		"typeStats":      typeStats,
		"metaConfigured": svc.MetaConfigured(),
		"aiConfigured":   svc.AIConfigured,
		"stats": map[string]int{
			"total_properties": len(properties),
			"active_listings":  activeCount,
			"pending_count":    pendingCount,
			"facebook_count":   fbCount,
			"total_users":      len(users),
			"total_sellers":    sellerCount,
		},
	})
}
