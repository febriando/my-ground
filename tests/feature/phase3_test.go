package feature_test

import (
	"net/url"
	"testing"

	"go.laravel.com/aitest"
	"go.laravel.com/model"

	"app/agents"
	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
)

func TestValuationAndAIAnalyzeHeuristicAndFakeLLM(t *testing.T) {
	client := tests.New(t)
	seller := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleSeller
	})

	target := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "target-medan"
		p.Price = 1600000000
		p.LandArea = 160
	})
	_ = model.Create(client.Context(), &models.PropertyLocation{
		PropertyID: target.ID, Province: "Sumut", City: "Medan", District: "Selayang", Subdistrict: "A", Address: "A",
		Latitude: 3.56, Longitude: 98.63, ElevationM: 28, SurroundingAvgElevation: 27,
	})
	_ = model.Create(client.Context(), &models.EnvironmentalRisk{
		PropertyID: target.ID, FloodScore: 25, FloodCategory: "Risiko Rendah", EarthquakeScore: 40, LandslideScore: 12,
		ElevationProfileJSON: "[]", AISummary: "Old", AIProsJSON: "[]", AIConsJSON: "[]", AIPriceVerdict: "Old", DataSource: "demo",
	})

	comp1 := client.Create(factories.Property, func(p *models.Property) {
		p.UserID = seller.ID
		p.Slug = "comp-1"
		p.Price = 1500000000
		p.LandArea = 150
	})
	_ = model.Create(client.Context(), &models.PropertyLocation{
		PropertyID: comp1.ID, Province: "Sumut", City: "Medan", District: "Selayang", Subdistrict: "B", Address: "B",
		Latitude: 3.57, Longitude: 98.64,
	})

	// Valuation API returns exact comparable metrics.
	client.GetJSON("/api/properties/target-medan/valuation").
		AssertOK().
		AssertJSONPath("comparable_count", 1)

	// Heuristic mode when AI key is absent.
	services.From(client.Context()).AIConfigured = false
	client.PostJSON("/api/properties/target-medan/ai-analyze", map[string]any{}).
		AssertOK().
		AssertJSONPath("mode", "heuristic_local")

	// Live LLM mode tested cleanly with aitest fake.
	fake := aitest.New(client).PreventStrayPrompts()
	aitest.ForAgent(fake, agents.PropertyAdvisor, aitest.Structured(agents.PropertyIntelligence{
		Summary:         "Lokasi strategis di Medan Selayang dengan risiko banjir rendah dan akses jalan baik.",
		Pros:            []string{"Akses jalan baik", "Elevasi aman"},
		Cons:            []string{"Verifikasi legalitas BPN tetap wajib"},
		PriceVerdict:    "Harga setara median pembanding.",
		MultiHazardNote: "Risiko komposit rendah-sedang.",
	}))
	services.From(client.Context()).AIConfigured = true

	client.PostJSON("/api/properties/target-medan/ai-analyze", map[string]any{}).
		AssertOK().
		AssertJSONPath("mode", "llm_live")
	fake.AssertPromptedCount(1)
}

func TestMetaGraphSyncReportsNotConfiguredHonestly(t *testing.T) {
	client := tests.New(t)
	admin := client.Create(factories.User, func(u *models.User) {
		u.Role = models.RoleAdmin
	})
	services.From(client.Context()).MetaAccessToken = ""
	services.From(client.Context()).MetaPageID = ""

	res := client.ActingAs(&admin).Post("/admin/meta-sync", url.Values{})
	res.AssertRedirect("/")
}
