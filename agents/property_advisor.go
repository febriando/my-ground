package agents

import (
	"go.laravel.com/ai"
)

type PropertyIntelligence struct {
	Summary         string   `json:"summary" description:"Ringkasan objektif kondisi lokasi, akses, dan risiko dalam Bahasa Indonesia."`
	Pros            []string `json:"pros" description:"Daftar 3 kelebihan lokasi berbasis data yang diberikan."`
	Cons            []string `json:"cons" description:"Daftar 2-4 risiko atau hal yang perlu diperiksa di lapangan."`
	PriceVerdict    string   `json:"price_verdict" description:"Komentar kewajaran harga berdasarkan pembanding pasar."`
	MultiHazardNote string   `json:"multi_hazard_note" description:"Ringkasan risiko gabungan banjir, gempa, dan longsor."`
}

var PropertyAdvisor = ai.AgentOf[PropertyIntelligence]("property-advisor").
	Model(ai.Balanced).
	MaxSteps(2).
	Instructions(
		"Anda adalah analis properti dan GIS Indonesia untuk platform Smart Property. " +
			"Berikan analisis objektif, ringkas, dan praktis dalam Bahasa Indonesia berdasarkan data yang disediakan. " +
			"JANGAN pernah mengklaim keamanan bangunan secara struktural atau keabsahan hukum sertifikat tanpa verifikasi resmi BPN/notaris/insinyur sipil. " +
			"Bedakan dengan tegas antara data observasi DEM/BMKG/OSM dan data simulasi demo.",
	)
