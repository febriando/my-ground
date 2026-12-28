package actions

import (
	"cmp"
	"context"
	"encoding/json"
	"fmt"
	"math"
	"slices"
	"strings"

	"go.laravel.com/model"

	"app/agents"
	"app/models"
)

type ComparableItem struct {
	ID          int64  `json:"id"`
	Title       string `json:"title"`
	Slug        string `json:"slug"`
	City        string `json:"city"`
	Price       int64  `json:"price"`
	LandArea    int64  `json:"land_area"`
	PricePerSqm int64  `json:"price_per_sqm"`
	FloodScore  int64  `json:"flood_score"`
	IsDemo      bool   `json:"is_demo"`
}

type ValuationReport struct {
	Scope             string           `json:"scope"`
	ComparableCount   int              `json:"comparable_count"`
	PropertyPriceSqm  int64            `json:"property_price_sqm"`
	MedianPriceSqm    int64            `json:"median_price_sqm"`
	EstimatedMinTotal int64            `json:"estimated_min_total"`
	EstimatedMidTotal int64            `json:"estimated_mid_total"`
	EstimatedMaxTotal int64            `json:"estimated_max_total"`
	DeviationPct      float64          `json:"deviation_pct"`
	Verdict           string           `json:"verdict"`
	MultiHazardScore  int64            `json:"multi_hazard_score"`
	MultiHazardLabel  string           `json:"multi_hazard_label"`
	Comparables       []ComparableItem `json:"comparables"`
	IsDemo            bool             `json:"is_demo"`
}

type AIAnalysisResult struct {
	Mode         string                      `json:"mode"`
	ProviderNote string                      `json:"provider_note"`
	Intelligence agents.PropertyIntelligence `json:"intelligence"`
	Valuation    ValuationReport             `json:"valuation"`
}

func ComputeMultiHazardScore(risk *models.EnvironmentalRisk) (int64, string) {
	if risk == nil {
		return 30, "Belum Dinilai"
	}
	// Weighted composite index: flood 45%, earthquake 30%, landslide 25%.
	composite := float64(risk.FloodScore)*0.45 + float64(risk.EarthquakeScore)*0.30 + float64(risk.LandslideScore)*0.25
	score := int64(math.Round(math.Max(0, math.Min(100, composite))))
	switch {
	case score <= 25:
		return score, "Rendah"
	case score <= 50:
		return score, "Sedang"
	case score <= 75:
		return score, "Tinggi"
	default:
		return score, "Sangat Tinggi"
	}
}

func ComputeValuation(ctx context.Context, prop *models.Property) (ValuationReport, error) {
	land := max(prop.LandArea, 1)
	propSqm := prop.Price / land

	candidates, err := model.Query[models.Property]().
		WhereEq("listing_status", models.ListingActive).
		WhereEq("transaction_type", prop.TransactionType).
		Where("id", "!=", prop.ID).
		With("location", "risk").
		Get(ctx)
	if err != nil {
		return ValuationReport{}, err
	}

	sameCityType := make([]ComparableItem, 0)
	sameType := make([]ComparableItem, 0)
	sameTx := make([]ComparableItem, 0)

	for _, c := range candidates {
		cLand := max(c.LandArea, 1)
		city := ""
		if c.Location != nil {
			city = c.Location.City
		}
		var floodScore int64
		if c.Risk != nil {
			floodScore = c.Risk.FloodScore
		}
		item := ComparableItem{
			ID:          c.ID,
			Title:       c.Title,
			Slug:        c.Slug,
			City:        city,
			Price:       c.Price,
			LandArea:    c.LandArea,
			PricePerSqm: c.Price / cLand,
			FloodScore:  floodScore,
			IsDemo:      c.IsDemo,
		}
		sameTx = append(sameTx, item)
		if c.PropertyType == prop.PropertyType {
			sameType = append(sameType, item)
			if prop.Location != nil && strings.EqualFold(city, prop.Location.City) {
				sameCityType = append(sameCityType, item)
			}
		}
	}

	var chosen []ComparableItem
	scope := "Pembanding transaksi sejenis (nasional demo)"
	switch {
	case len(sameCityType) >= 2:
		chosen = sameCityType
		scope = fmt.Sprintf("Pembanding %s di %s", prop.PropertyType, prop.Location.City)
	case len(sameType) >= 2:
		chosen = sameType
		scope = fmt.Sprintf("Pembanding jenis %s (lintas kota)", prop.PropertyType)
	default:
		chosen = sameTx
	}

	if len(chosen) > 6 {
		slices.SortFunc(chosen, func(a, b ComparableItem) int {
			da := math.Abs(float64(a.PricePerSqm - propSqm))
			db := math.Abs(float64(b.PricePerSqm - propSqm))
			return cmp.Compare(da, db)
		})
		chosen = chosen[:6]
	}

	var medianSqm = propSqm
	if len(chosen) > 0 {
		sqms := make([]int64, len(chosen))
		for i, it := range chosen {
			sqms[i] = it.PricePerSqm
		}
		slices.Sort(sqms)
		mid := len(sqms) / 2
		if len(sqms)%2 == 0 {
			medianSqm = (sqms[mid-1] + sqms[mid]) / 2
		} else {
			medianSqm = sqms[mid]
		}
	}

	midTotal := medianSqm * land
	minTotal := int64(math.Round(float64(midTotal) * 0.88))
	maxTotal := int64(math.Round(float64(midTotal) * 1.12))

	deviationPct := 0.0
	if medianSqm > 0 {
		deviationPct = round1(((float64(propSqm) - float64(medianSqm)) / float64(medianSqm)) * 100.0)
	}

	verdict := "Harga berada dalam rentang wajar pasar pembanding (±12%)."
	if deviationPct > 12 {
		verdict = fmt.Sprintf("Harga tercatat +%.1f%% di atas median pembanding. Periksa keunggulan lokasi/bangunan atau pertimbangkan negosiasi.", deviationPct)
	} else if deviationPct < -12 {
		verdict = fmt.Sprintf("Harga tercatat %.1f%% di bawah median pembanding. Pastikan pemeriksaan legalitas & risiko lingkungan sebelum transaksi.", deviationPct)
	}

	mhScore, mhLabel := ComputeMultiHazardScore(prop.Risk)

	return ValuationReport{
		Scope:             scope,
		ComparableCount:   len(chosen),
		PropertyPriceSqm:  propSqm,
		MedianPriceSqm:    medianSqm,
		EstimatedMinTotal: minTotal,
		EstimatedMidTotal: midTotal,
		EstimatedMaxTotal: maxTotal,
		DeviationPct:      deviationPct,
		Verdict:           verdict,
		MultiHazardScore:  mhScore,
		MultiHazardLabel:  mhLabel,
		Comparables:       chosen,
		IsDemo:            true,
	}, nil
}

func BuildHeuristicIntelligence(prop *models.Property, val ValuationReport) agents.PropertyIntelligence {
	city := "lokasi ini"
	elevText := "belum tersedia"
	roadDist := int64(0)
	riverDist := int64(0)
	if prop.Location != nil {
		city = fmt.Sprintf("%s, %s", prop.Location.District, prop.Location.City)
		elevText = fmt.Sprintf("%.1f mdpl", prop.Location.ElevationM)
		roadDist = prop.Location.NearestMainRoadM
		riverDist = prop.Location.NearestRiverM
	}

	floodScore := int64(0)
	quakeScore := int64(0)
	landslideScore := int64(0)
	dataLabel := "DATA DEMO"
	if prop.Risk != nil {
		floodScore = prop.Risk.FloodScore
		quakeScore = prop.Risk.EarthquakeScore
		landslideScore = prop.Risk.LandslideScore
		if prop.Risk.GeoDataMode == "hybrid_dem" {
			dataLabel = "HYBRID LIVE DEM"
		}
	}

	pros := []string{
		fmt.Sprintf("Akses jalan kategori %s (±%d m dari jalan utama)", strings.ReplaceAll(prop.RoadAccess, "_", " "), roadDist),
		fmt.Sprintf("Tercatat memiliki status sertifikat %s dengan luas tanah %d m²", prop.CertificateStatus, prop.LandArea),
	}
	if floodScore <= 35 {
		pros = append(pros, fmt.Sprintf("Indikator risiko banjir tergolong rendah (%d/100)", floodScore))
	}
	if val.DeviationPct <= 5 {
		pros = append(pros, fmt.Sprintf("Harga/m² kompetitif terhadap median pembanding (%+.1f%%)", val.DeviationPct))
	}

	cons := []string{
		"Status hukum sertifikat, IMB/PBG, dan batas tanah tetap wajib diverifikasi melalui BPN & PPAT/notaris resmi",
	}
	if floodScore >= 50 {
		cons = append(cons, fmt.Sprintf("Risiko banjir tergolong sedang-tinggi (%d/100) dengan jarak sungai ±%d m", floodScore, riverDist))
	}
	if quakeScore >= 60 {
		cons = append(cons, fmt.Sprintf("Paparan seismik relatif tinggi (%d/100); periksa standar struktur tahan gempa", quakeScore))
	}
	if landslideScore >= 40 {
		cons = append(cons, fmt.Sprintf("Risiko longsor perlu diperhatikan (%d/100); evaluasi kestabilan lereng", landslideScore))
	}

	summary := fmt.Sprintf(
		"Properti di %s berada pada elevasi %s dengan jarak ±%d m ke jalan utama. Skor risiko gabungan (banjir/gempa/longsor) adalah %d/100 (%s). Sumber evaluasi saat ini: %s.",
		city, elevText, roadDist, val.MultiHazardScore, val.MultiHazardLabel, dataLabel,
	)

	multiNote := fmt.Sprintf(
		"Indeks komposit multi-bencana %d/100 (%s) — bobot: Banjir %d/100 (45%%), Gempa %d/100 (30%%), Longsor %d/100 (25%%). Bukan pengganti kajian resmi BNPB/BPBD.",
		val.MultiHazardScore, val.MultiHazardLabel, floodScore, quakeScore, landslideScore,
	)

	return agents.PropertyIntelligence{
		Summary:         summary,
		Pros:            pros,
		Cons:            cons,
		PriceVerdict:    val.Verdict,
		MultiHazardNote: multiNote,
	}
}

func RunPropertyAIAnalysis(ctx context.Context, prop *models.Property, aiConfigured bool) (AIAnalysisResult, error) {
	val, err := ComputeValuation(ctx, prop)
	if err != nil {
		return AIAnalysisResult{}, err
	}

	heuristic := BuildHeuristicIntelligence(prop, val)
	result := AIAnalysisResult{
		Mode:         "heuristic_local",
		ProviderNote: "API key LLM belum dikonfigurasi pada .env — menggunakan analisis heuristik lokal transparan.",
		Intelligence: heuristic,
		Valuation:    val,
	}

	if aiConfigured {
		prompt := buildPropertyPrompt(prop, val)
		res, err := agents.PropertyAdvisor.Prompt(prompt).Run(ctx)
		if err == nil && res != nil && res.Output.Summary != "" {
			result.Mode = "llm_live"
			result.ProviderNote = "Analisis dihasilkan oleh AI Agent (go.laravel.com/ai)."
			result.Intelligence = res.Output
		} else if err != nil {
			result.ProviderNote = fmt.Sprintf("LLM tidak tersedia (%v) — beralih ke analisis heuristik lokal.", err)
		}
	}

	// Persist latest analysis back to environmental_risks when available.
	if prop.Risk != nil {
		prop.Risk.AISummary = result.Intelligence.Summary
		if raw, err := json.Marshal(result.Intelligence.Pros); err == nil {
			prop.Risk.AIProsJSON = string(raw)
		}
		if raw, err := json.Marshal(result.Intelligence.Cons); err == nil {
			prop.Risk.AIConsJSON = string(raw)
		}
		prop.Risk.AIPriceVerdict = result.Intelligence.PriceVerdict
		_ = model.Save(ctx, prop.Risk)
	}

	return result, nil
}

func buildPropertyPrompt(prop *models.Property, val ValuationReport) string {
	city, elev, roadDist, riverDist := "-", 0.0, int64(0), int64(0)
	if prop.Location != nil {
		city = prop.Location.District + ", " + prop.Location.City + ", " + prop.Location.Province
		elev = prop.Location.ElevationM
		roadDist = prop.Location.NearestMainRoadM
		riverDist = prop.Location.NearestRiverM
	}
	flood, quake, slide, mode := int64(0), int64(0), int64(0), "demo"
	if prop.Risk != nil {
		flood = prop.Risk.FloodScore
		quake = prop.Risk.EarthquakeScore
		slide = prop.Risk.LandslideScore
		mode = prop.Risk.GeoDataMode
	}
	return fmt.Sprintf(
		"Analisis properti berikut:\n"+
			"Judul: %s\nLokasi: %s\nTransaksi: %s (%s)\nHarga: Rp %d (LT %d m2, LB %d m2, Harga/m2: Rp %d)\n"+
			"Median Pembanding: Rp %d/m2 (Selisih: %.1f%%, %d pembanding)\n"+
			"Sertifikat: %s\nElevasi: %.1f mdpl | Jarak Jalan Utama: %d m | Jarak Sungai: %d m\n"+
			"Skor Banjir: %d/100 | Skor Gempa: %d/100 | Skor Longsor: %d/100 | Komposit: %d/100 (%s)\n"+
			"Mode Data GIS: %s",
		prop.Title, city, prop.TransactionType, prop.PropertyType, prop.Price, prop.LandArea, prop.BuildingArea, val.PropertyPriceSqm,
		val.MedianPriceSqm, val.DeviationPct, val.ComparableCount,
		prop.CertificateStatus, elev, roadDist, riverDist,
		flood, quake, slide, val.MultiHazardScore, val.MultiHazardLabel, mode,
	)
}
