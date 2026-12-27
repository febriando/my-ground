package seeders

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"time"

	"go.laravel.com/model"
	"go.laravel.com/str"

	"app/actions"
	"app/models"
)

type demoSpec struct {
	title           string
	description     string
	transaction     string
	propType        string
	price           int64
	priceUnit       string
	landArea        int64
	buildingArea    int64
	bedrooms        int64
	bathrooms       int64
	floors          int64
	carport         int64
	cert            string
	roadAccess      string
	roadWidth       float64
	facing          string
	electric        int64
	water           string
	yearBuilt       int64
	condition       string
	sellerName      string
	sellerPhone     string
	sourceCode      string
	verifyStatus    string
	isFeatured      bool
	externalURL     string
	province        string
	city            string
	district        string
	subdistrict     string
	address         string
	lat             float64
	lng             float64
	elev            float64
	avgElev         float64
	slope           float64
	roadDist        int64
	riverDist       int64
	riverName       string
	floodScore      int64
	quakeZone       string
	quakeScore      int64
	faultKm         float64
	faultName       string
	landslideScore  int64
	aqi             int64
	density         string
	greenPct        float64
	noise           string
	drainage        string
	drainDist       int64
	images          []string
	histYear        int64
	histImpact      string
	histNote        string
}

func seedDemoProperties(ctx context.Context, sellerID, adminID int64, sources map[string]int64) error {
	now := time.Now().UTC()

	specs := []demoSpec{
		// MEDAN (4)
		{
			title: "Rumah Modern Tropis Setiabudi Medan",
			description: "Hunian keluarga 2 lantai bergaya tropis modern di kawasan premium Setiabudi. Dekat kampus USU, Ring Road City Walks, dan akses jalan arteri besar. Lingkungan tenang dengan drainase tertutup.",
			transaction: "jual", propType: "rumah", price: 2450000000, priceUnit: "total",
			landArea: 220, buildingArea: 280, bedrooms: 4, bathrooms: 3, floors: 2, carport: 2,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 8, facing: "Timur", electric: 4400, water: "PDAM", yearBuilt: 2023, condition: "baru",
			sellerName: "Budi Santoso", sellerPhone: "081260002002", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "Sumatera Utara", city: "Medan", district: "Medan Selayang", subdistrict: "Tanjung Sari",
			address: "Jl. Setiabudi Komp. Griya Tropis No. 12, Medan Selayang", lat: 3.5628, lng: 98.6366,
			elev: 31.5, avgElev: 29.8, slope: 1.8, roadDist: 180, riverDist: 640, riverName: "Sungai Babura",
			floodScore: 24, quakeZone: "Zona Sedang (Demo)", quakeScore: 42, faultKm: 28.4, faultName: "Sesar Renun (Demo)", landslideScore: 10,
			aqi: 54, density: "sedang", greenPct: 32, noise: "rendah", drainage: "baik", drainDist: 18,
			images: []string{"https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2022, histImpact: "ringan", histNote: "Genangan tipis di simpang jalan utama saat hujan ekstrem 2 jam.",
		},
		{
			title: "Ruko 3 Lantai Strategis Kawasan Kesawan",
			description: "Ruko komersial siap usaha di koridor bisnis bersejarah Kesawan, Medan Barat. Cocok untuk kantor, kafe, atau showroom perbankan dengan area parkir depan memadai.",
			transaction: "jual", propType: "ruko", price: 3800000000, priceUnit: "total",
			landArea: 96, buildingArea: 260, bedrooms: 0, bathrooms: 3, floors: 3, carport: 2,
			cert: "HGB", roadAccess: "jalan_utama", roadWidth: 14, facing: "Utara", electric: 5500, water: "PDAM", yearBuilt: 2019, condition: "terawat",
			sellerName: "Hendra Wijaya", sellerPhone: "081370001122", sourceCode: "facebook_manual", verifyStatus: models.VerifyPending, isFeatured: true,
			externalURL: "https://www.facebook.com/marketplace/item/demo-ruko-kesawan-medan",
			province: "Sumatera Utara", city: "Medan", district: "Medan Barat", subdistrict: "Kesawan",
			address: "Jl. Ahmad Yani No. 88 (Area Komersial), Kesawan, Medan", lat: 3.5882, lng: 98.6789,
			elev: 21.0, avgElev: 22.8, slope: 0.7, roadDist: 10, riverDist: 280, riverName: "Sungai Deli",
			floodScore: 68, quakeZone: "Zona Sedang (Demo)", quakeScore: 44, faultKm: 32.1, faultName: "Sesar Renun (Demo)", landslideScore: 8,
			aqi: 74, density: "tinggi", greenPct: 11, noise: "tinggi", drainage: "kurang", drainDist: 22,
			images: []string{"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2024, histImpact: "tinggi", histNote: "Luapan musiman sekitar koridor Sungai Deli mencapai ±55 cm (data demo).",
		},
		{
			title: "Tanah Kavling Siap Bangun Ring Road Sunggal",
			description: "Tanah datar berbentuk persegi panjang, sudah dipagar keliling dan memiliki akses mobil dua arah. Ideal untuk perumahan cluster mini atau gudang ringan.",
			transaction: "jual", propType: "tanah", price: 1150000000, priceUnit: "total",
			landArea: 420, buildingArea: 0, bedrooms: 0, bathrooms: 0, floors: 0, carport: 0,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 7, facing: "Selatan", electric: 0, water: "Sumur Bor", yearBuilt: 0, condition: "kavling",
			sellerName: "Dewi Lestari", sellerPhone: "081265554321", sourceCode: "facebook_manual", verifyStatus: models.VerifyPending, isFeatured: false,
			externalURL: "https://www.facebook.com/groups/demo-properti-medan/posts/90123",
			province: "Sumatera Utara", city: "Medan", district: "Medan Sunggal", subdistrict: "Lalang",
			address: "Jl. Sunggal Komp. Graha Mandiri Kav. B7, Medan", lat: 3.5835, lng: 98.6221,
			elev: 26.8, avgElev: 26.2, slope: 1.1, roadDist: 260, riverDist: 790, riverName: "Sungai Belawan",
			floodScore: 34, quakeZone: "Zona Sedang (Demo)", quakeScore: 41, faultKm: 26.7, faultName: "Sesar Renun (Demo)", landslideScore: 12,
			aqi: 61, density: "sedang", greenPct: 38, noise: "sedang", drainage: "sedang", drainDist: 40,
			images: []string{"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2021, histImpact: "ringan", histNote: "Tidak tercatat genangan permanen pada titik kavling utama (demo).",
		},
		{
			title: "Gudang Logistik Modern Kawasan Industri KIM",
			description: "Gudang rangka baja WF dengan tinggi plafon 11 meter, lantai beton K-350, dan loading dock kontainer 40 feet. Dekat akses Tol Belmera.",
			transaction: "sewa", propType: "gudang", price: 420000000, priceUnit: "per_tahun",
			landArea: 1200, buildingArea: 850, bedrooms: 0, bathrooms: 2, floors: 1, carport: 6,
			cert: "HGB", roadAccess: "jalan_utama", roadWidth: 16, facing: "Barat", electric: 16500, water: "PDAM", yearBuilt: 2021, condition: "terawat",
			sellerName: "PT Logistik Prima Sumut", sellerPhone: "081160008899", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "Sumatera Utara", city: "Medan", district: "Medan Deli", subdistrict: "Mabar",
			address: "Jl. Pulau Nias No. 5, Kawasan Industri Medan II", lat: 3.6612, lng: 98.6745,
			elev: 9.4, avgElev: 11.2, slope: 0.4, roadDist: 45, riverDist: 390, riverName: "Sungai Deli Hilir",
			floodScore: 76, quakeZone: "Zona Sedang (Demo)", quakeScore: 40, faultKm: 39.2, faultName: "Sesar Renun (Demo)", landslideScore: 6,
			aqi: 78, density: "sedang", greenPct: 14, noise: "tinggi", drainage: "sedang", drainDist: 30,
			images: []string{"https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2024, histImpact: "sedang", histNote: "Genangan rob dan hujan di akses timur kawasan saat pasang tinggi (demo).",
		},
		// DELI SERDANG (3)
		{
			title: "Rumah Cluster Minimalis Tanjung Morawa",
			description: "Hunian asri dalam cluster one-gate system dekat gerbang Tol Tanjung Morawa dan Bandara Kualanamu. Bebas hiruk pikuk kota dengan taman lingkungan luas.",
			transaction: "jual", propType: "rumah", price: 685000000, priceUnit: "total",
			landArea: 112, buildingArea: 72, bedrooms: 3, bathrooms: 2, floors: 1, carport: 1,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 7, facing: "Timur", electric: 2200, water: "PDAM", yearBuilt: 2024, condition: "baru",
			sellerName: "Budi Santoso", sellerPhone: "081260002002", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "Sumatera Utara", city: "Deli Serdang", district: "Tanjung Morawa", subdistrict: "Limau Manis",
			address: "Perum Green Morawa Blok C-14, Tanjung Morawa", lat: 3.5245, lng: 98.7812,
			elev: 34.2, avgElev: 31.5, slope: 1.9, roadDist: 320, riverDist: 920, riverName: "Sungai Belumai",
			floodScore: 19, quakeZone: "Zona Sedang (Demo)", quakeScore: 39, faultKm: 34.8, faultName: "Sesar Renun (Demo)", landslideScore: 12,
			aqi: 46, density: "rendah", greenPct: 44, noise: "rendah", drainage: "baik", drainDist: 15,
			images: []string{"https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2020, histImpact: "ringan", histNote: "Area perumahan berada di kontur tinggi tanpa catatan banjir besar.",
		},
		{
			title: "Tanah Luas Pinggir Jalan Lubuk Pakam",
			description: "Lahan datar strategis cocok untuk pengembangan perumahan subsidi, sekolah swasta, atau rest area menuju koridor Kualanamu.",
			transaction: "jual", propType: "tanah", price: 1850000000, priceUnit: "total",
			landArea: 1500, buildingArea: 0, bedrooms: 0, bathrooms: 0, floors: 0, carport: 0,
			cert: "SHM", roadAccess: "jalan_utama", roadWidth: 12, facing: "Utara", electric: 0, water: "Sumur Bor", yearBuilt: 0, condition: "kavling",
			sellerName: "Arman Hakim", sellerPhone: "082166778899", sourceCode: "facebook_manual", verifyStatus: models.VerifyPending, isFeatured: false,
			externalURL: "https://www.facebook.com/marketplace/item/demo-tanah-lubuk-pakam",
			province: "Sumatera Utara", city: "Deli Serdang", district: "Lubuk Pakam", subdistrict: "Pagar Jati",
			address: "Jl. Medan–Lubuk Pakam KM 27, Deli Serdang", lat: 3.5531, lng: 98.8764,
			elev: 19.6, avgElev: 20.1, slope: 0.9, roadDist: 15, riverDist: 510, riverName: "Sungai Ular",
			floodScore: 43, quakeZone: "Zona Sedang (Demo)", quakeScore: 37, faultKm: 42.5, faultName: "Sesar Renun (Demo)", landslideScore: 9,
			aqi: 51, density: "rendah", greenPct: 58, noise: "sedang", drainage: "sedang", drainDist: 35,
			images: []string{"https://images.unsplash.com/photo-1628624747186-a941c476b7ef?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2023, histImpact: "ringan", histNote: "Genangan di bahu jalan lintas saat drainase tersumbat.",
		},
		{
			title: "Villa Sejuk Pegunungan Sibolangit",
			description: "Villa kayu dan beton modern dengan pemandangan perbukitan hijau Sibolangit. Udara sejuk sepanjang hari, cocok untuk hunian akhir pekan atau sewa wisata.",
			transaction: "jual", propType: "villa", price: 1650000000, priceUnit: "total",
			landArea: 680, buildingArea: 210, bedrooms: 4, bathrooms: 3, floors: 2, carport: 3,
			cert: "AJB", roadAccess: "jalan_lingkungan", roadWidth: 6, facing: "Barat", electric: 3500, water: "Mata Air Pegunungan", yearBuilt: 2022, condition: "terawat",
			sellerName: "Budi Santoso", sellerPhone: "081260002002", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "Sumatera Utara", city: "Deli Serdang", district: "Sibolangit", subdistrict: "Bandar Baru",
			address: "Jl. Jamin Ginting Komp. Pinus Asri No. 4, Sibolangit", lat: 3.2964, lng: 98.5452,
			elev: 615.0, avgElev: 598.0, slope: 14.5, roadDist: 420, riverDist: 480, riverName: "Aliran Anak Sungai Sembahe",
			floodScore: 12, quakeZone: "Zona Menengah-Tinggi (Demo)", quakeScore: 62, faultKm: 8.2, faultName: "Sesar Renun (Demo)", landslideScore: 64,
			aqi: 22, density: "rendah", greenPct: 78, noise: "rendah", drainage: "baik", drainDist: 20,
			images: []string{"https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2021, histImpact: "ringan", histNote: "Risiko banjir sangat rendah; perlu perhatian pada kestabilan lereng belakang.",
		},
		// JAKARTA (3)
		{
			title: "Townhouse Eksklusif Kemang Selatan",
			description: "Hunian townhouse privat dengan kolam renang mini dan ruang kerja terpisah di kawasan favorit Kemang. Sistem keamanan 24 jam dan CCTV terpadu.",
			transaction: "jual", propType: "rumah", price: 8900000000, priceUnit: "total",
			landArea: 260, buildingArea: 390, bedrooms: 5, bathrooms: 4, floors: 3, carport: 3,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 9, facing: "Utara", electric: 11000, water: "PAM Jaya", yearBuilt: 2023, condition: "baru",
			sellerName: "Andi Nugroho", sellerPhone: "081180005566", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "DKI Jakarta", city: "Jakarta Selatan", district: "Mampang Prapatan", subdistrict: "Bangka",
			address: "Jl. Kemang Selatan VIII No. 19, Jakarta Selatan", lat: -6.2665, lng: 106.8147,
			elev: 16.5, avgElev: 18.2, slope: 1.0, roadDist: 150, riverDist: 310, riverName: "Kali Krukut",
			floodScore: 62, quakeZone: "Zona Sedang (Demo)", quakeScore: 48, faultKm: 24.0, faultName: "Sesar Baribis (Demo)", landslideScore: 8,
			aqi: 96, density: "tinggi", greenPct: 18, noise: "sedang", drainage: "sedang", drainDist: 25,
			images: []string{"https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2023, histImpact: "sedang", histNote: "Genangan di ruas Kemang Raya saat debit Kali Krukut puncak (demo).",
		},
		{
			title: "Apartemen 2BR Siap Huni Koridor Sudirman",
			description: "Unit lantai tinggi dengan pemandangan skyline CBD Sudirman, akses jalan kaki ke stasiun MRT dan halte TransJakarta. Furnished lengkap standar eksekutif.",
			transaction: "sewa", propType: "apartemen", price: 180000000, priceUnit: "per_tahun",
			landArea: 78, buildingArea: 78, bedrooms: 2, bathrooms: 2, floors: 24, carport: 1,
			cert: "SHSRS", roadAccess: "jalan_utama", roadWidth: 20, facing: "Timur", electric: 5500, water: "PAM Jaya", yearBuilt: 2021, condition: "terawat",
			sellerName: "Metro Property Jakarta", sellerPhone: "081290007788", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "DKI Jakarta", city: "Jakarta Selatan", district: "Setiabudi", subdistrict: "Karet Semanggi",
			address: "Jl. Jend. Sudirman Kav. 52, Setiabudi, Jakarta Selatan", lat: -6.2248, lng: 106.8096,
			elev: 21.0, avgElev: 19.8, slope: 0.5, roadDist: 20, riverDist: 620, riverName: "Kali Ciliwung Barat",
			floodScore: 31, quakeZone: "Zona Sedang (Demo)", quakeScore: 49, faultKm: 27.5, faultName: "Sesar Baribis (Demo)", landslideScore: 4,
			aqi: 104, density: "tinggi", greenPct: 12, noise: "tinggi", drainage: "baik", drainDist: 15,
			images: []string{"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2020, histImpact: "ringan", histNote: "Area tower berada pada podium tinggi; akses jalan sekitar terkendali.",
		},
		{
			title: "Ruko Boulevard 4 Lantai Kelapa Gading",
			description: "Ruko premium menghadap jalan boulevard utama dengan trafik harian tinggi. Cocok untuk klinik kecantikan, bank cabang, atau kantor pusat UMKM.",
			transaction: "jual", propType: "ruko", price: 6200000000, priceUnit: "total",
			landArea: 112, buildingArea: 380, bedrooms: 0, bathrooms: 4, floors: 4, carport: 3,
			cert: "HGB", roadAccess: "jalan_utama", roadWidth: 18, facing: "Selatan", electric: 13200, water: "PAM Jaya", yearBuilt: 2018, condition: "terawat",
			sellerName: "Kurniawan Realty", sellerPhone: "081588991100", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "DKI Jakarta", city: "Jakarta Utara", district: "Kelapa Gading", subdistrict: "Kelapa Gading Timur",
			address: "Jl. Boulevard Raya Blok QA3 No. 8, Kelapa Gading", lat: -6.1619, lng: 106.9056,
			elev: 3.4, avgElev: 4.5, slope: 0.3, roadDist: 12, riverDist: 210, riverName: "Kali Sunter",
			floodScore: 84, quakeZone: "Zona Sedang (Demo)", quakeScore: 46, faultKm: 31.2, faultName: "Sesar Baribis (Demo)", landslideScore: 3,
			aqi: 98, density: "tinggi", greenPct: 9, noise: "tinggi", drainage: "kurang", drainDist: 18,
			images: []string{"https://images.unsplash.com/photo-1554469384-e58fac16e23a?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2024, histImpact: "tinggi", histNote: "Area elevasi rendah dekat pesisir; riwayat genangan 40–90 cm (data demo).",
		},
		// BANDUNG (2)
		{
			title: "Rumah Arsitek Elevasi Tinggi Dago Pakar",
			description: "Hunian kontemporer di perbukitan Dago Pakar dengan pencahayaan alami maksimal, bebas banjir, dan udara bersih pegunungan Bandung Utara.",
			transaction: "jual", propType: "rumah", price: 5400000000, priceUnit: "total",
			landArea: 380, buildingArea: 340, bedrooms: 4, bathrooms: 4, floors: 2, carport: 3,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 8, facing: "Selatan", electric: 5500, water: "Artesis & PDAM", yearBuilt: 2022, condition: "baru",
			sellerName: "Priangan Estates", sellerPhone: "081220003344", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "Jawa Barat", city: "Bandung", district: "Cimenyan", subdistrict: "Mekarsaluyu",
			address: "Jl. Bukit Pakar Utara No. 41, Dago Pakar, Bandung", lat: -6.8624, lng: 107.6285,
			elev: 942.0, avgElev: 926.0, slope: 11.4, roadDist: 280, riverDist: 720, riverName: "Sungai Cikapundung",
			floodScore: 10, quakeZone: "Zona Tinggi (Demo)", quakeScore: 71, faultKm: 6.4, faultName: "Sesar Lembang (Demo)", landslideScore: 48,
			aqi: 34, density: "rendah", greenPct: 68, noise: "rendah", drainage: "baik", drainDist: 22,
			images: []string{"https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2021, histImpact: "ringan", histNote: "Tidak pernah terjadi banjir; perhatikan jarak terhadap Sesar Lembang & perkuatan struktur.",
		},
		{
			title: "Villa Modern Halaman Luas Lembang",
			description: "Villa investasi wisata di kawasan Lembang dengan 5 kamar tidur, rooftop view Gunung Tangkuban Perahu, dan area BBQ outdoor.",
			transaction: "jual", propType: "villa", price: 3250000000, priceUnit: "total",
			landArea: 520, buildingArea: 260, bedrooms: 5, bathrooms: 4, floors: 2, carport: 4,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 7, facing: "Utara", electric: 4400, water: "Sumur Bor", yearBuilt: 2023, condition: "baru",
			sellerName: "Rina Kusuma", sellerPhone: "081322445566", sourceCode: "facebook_manual", verifyStatus: models.VerifyPending, isFeatured: false,
			externalURL: "https://www.facebook.com/marketplace/item/demo-villa-lembang-bandung",
			province: "Jawa Barat", city: "Bandung Barat", district: "Lembang", subdistrict: "Cikole",
			address: "Jl. Maribaya Timur Komp. Pinewood No. 7, Lembang", lat: -6.8142, lng: 107.6489,
			elev: 1245.0, avgElev: 1230.0, slope: 13.8, roadDist: 360, riverDist: 860, riverName: "Aliran Cikawari",
			floodScore: 8, quakeZone: "Zona Tinggi (Demo)", quakeScore: 76, faultKm: 3.1, faultName: "Sesar Lembang (Demo)", landslideScore: 59,
			aqi: 25, density: "rendah", greenPct: 74, noise: "rendah", drainage: "baik", drainDist: 25,
			images: []string{"https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2022, histImpact: "ringan", histNote: "Risiko genangan minimal; wajib evaluasi geoteknik lereng & struktur tahan gempa.",
		},
		// SURABAYA (2)
		{
			title: "Rumah Mewah Cluster Pakuwon Indah",
			description: "Hunian klasik modern 2 lantai di kawasan elit Surabaya Barat. Dekat Pakuwon Mall, rumah sakit internasional, dan lapangan golf.",
			transaction: "jual", propType: "rumah", price: 7600000000, priceUnit: "total",
			landArea: 300, buildingArea: 420, bedrooms: 5, bathrooms: 4, floors: 2, carport: 3,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 12, facing: "Timur", electric: 7700, water: "PDAM", yearBuilt: 2021, condition: "terawat",
			sellerName: "Surabaya Prime Property", sellerPhone: "081130009911", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "Jawa Timur", city: "Surabaya", district: "Sambikerep", subdistrict: "Lontar",
			address: "Jl. Bukit Darmo Golf Boulevard No. 28, Surabaya Barat", lat: -7.2896, lng: 112.6774,
			elev: 14.2, avgElev: 12.6, slope: 1.2, roadDist: 110, riverDist: 820, riverName: "Kali Lamong Selatan",
			floodScore: 27, quakeZone: "Zona Sedang (Demo)", quakeScore: 43, faultKm: 19.5, faultName: "Sesar Kendeng (Demo)", landslideScore: 7,
			aqi: 69, density: "sedang", greenPct: 31, noise: "rendah", drainage: "baik", drainDist: 16,
			images: []string{"https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2022, histImpact: "ringan", histNote: "Sistem drainase kawasan mandiri dengan kolam retensi aktif.",
		},
		{
			title: "Ruko Kantor 3 Lantai Gubeng Surabaya",
			description: "Ruko corner strategis dekat Stasiun Surabaya Gubeng dan RSUD Dr. Soetomo. Cocok untuk kantor jasa profesional, apotek, atau kuliner.",
			transaction: "sewa", propType: "ruko", price: 195000000, priceUnit: "per_tahun",
			landArea: 90, buildingArea: 240, bedrooms: 0, bathrooms: 3, floors: 3, carport: 2,
			cert: "HGB", roadAccess: "jalan_utama", roadWidth: 14, facing: "Barat", electric: 5500, water: "PDAM", yearBuilt: 2017, condition: "terawat",
			sellerName: "Jatim Komersial", sellerPhone: "081231112233", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "Jawa Timur", city: "Surabaya", district: "Gubeng", subdistrict: "Airlangga",
			address: "Jl. Kertajaya No. 114, Gubeng, Surabaya", lat: -7.2784, lng: 112.7568,
			elev: 6.1, avgElev: 7.0, slope: 0.4, roadDist: 15, riverDist: 460, riverName: "Kali Surabaya",
			floodScore: 52, quakeZone: "Zona Sedang (Demo)", quakeScore: 45, faultKm: 15.8, faultName: "Sesar Surabaya (Demo)", landslideScore: 4,
			aqi: 79, density: "tinggi", greenPct: 13, noise: "tinggi", drainage: "sedang", drainDist: 20,
			images: []string{"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2023, histImpact: "sedang", histNote: "Genangan lokal di ruas jalan utama saat hujan deras berdurasi >90 menit (demo).",
		},
		// YOGYAKARTA (2)
		{
			title: "Rumah Industrial Modern Sleman Utara",
			description: "Rumah 2 lantai dekat UGM dan Ring Road Utara dengan konsep industrial hangat. Sangat potensial untuk hunian keluarga maupun guesthouse harian.",
			transaction: "jual", propType: "rumah", price: 1890000000, priceUnit: "total",
			landArea: 165, buildingArea: 195, bedrooms: 4, bathrooms: 3, floors: 2, carport: 2,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 6.5, facing: "Selatan", electric: 3500, water: "Sumur Bor", yearBuilt: 2024, condition: "baru",
			sellerName: "Budi Santoso", sellerPhone: "081260002002", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "DI Yogyakarta", city: "Sleman", district: "Ngaglik", subdistrict: "Sariharjo",
			address: "Jl. Palagan Tentara Pelajar KM 8, Ngaglik, Sleman", lat: -7.7291, lng: 110.3765,
			elev: 192.5, avgElev: 188.0, slope: 2.8, roadDist: 160, riverDist: 610, riverName: "Kali Code",
			floodScore: 18, quakeZone: "Zona Menengah-Tinggi (Demo)", quakeScore: 66, faultKm: 18.2, faultName: "Sesar Opak (Demo)", landslideScore: 16,
			aqi: 44, density: "sedang", greenPct: 48, noise: "rendah", drainage: "baik", drainDist: 20,
			images: []string{"https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2021, histImpact: "ringan", histNote: "Elevasi tinggi aman dari banjir luapan; perhatikan standar bangunan tahan gempa DIY.",
		},
		{
			title: "Tanah Kavling Strategis Ring Road Bantul",
			description: "Tanah pekarangan rata di jalur berkembang selatan Yogyakarta. Akses truk masuk, dekat kampus ISI dan pusat kuliner Kasongan.",
			transaction: "jual", propType: "tanah", price: 780000000, priceUnit: "total",
			landArea: 320, buildingArea: 0, bedrooms: 0, bathrooms: 0, floors: 0, carport: 0,
			cert: "SHM", roadAccess: "gang_mobil", roadWidth: 5, facing: "Timur", electric: 0, water: "Sumur", yearBuilt: 0, condition: "kavling",
			sellerName: "Jogja Properti Lokal", sellerPhone: "085729004455", sourceCode: "facebook_manual", verifyStatus: models.VerifyPending, isFeatured: false,
			externalURL: "https://www.facebook.com/groups/demo-properti-jogja/posts/44321",
			province: "DI Yogyakarta", city: "Bantul", district: "Sewon", subdistrict: "Pendowoharjo",
			address: "Jl. Bantul KM 6,5 Area Pendowoharjo, Sewon, Bantul", lat: -7.8543, lng: 110.3512,
			elev: 68.0, avgElev: 67.5, slope: 1.5, roadDist: 240, riverDist: 490, riverName: "Kali Winongo",
			floodScore: 36, quakeZone: "Zona Tinggi (Demo)", quakeScore: 74, faultKm: 9.8, faultName: "Sesar Opak (Demo)", landslideScore: 14,
			aqi: 41, density: "rendah", greenPct: 62, noise: "rendah", drainage: "sedang", drainDist: 45,
			images: []string{"https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2022, histImpact: "ringan", histNote: "Relatif jauh dari cekungan utama; risiko seismik wilayah selatan perlu diperhatikan.",
		},
		// BALI (2)
		{
			title: "Villa Tropis View Sawah Ubud Gianyar",
			description: "Villa eksotis menghadap hamparan sawah terasering Ubud dengan kolam renang infinity 12 meter. Tingkat okupansi sewa harian tinggi sepanjang tahun.",
			transaction: "jual", propType: "villa", price: 6900000000, priceUnit: "total",
			landArea: 540, buildingArea: 290, bedrooms: 3, bathrooms: 3, floors: 2, carport: 2,
			cert: "SHM", roadAccess: "jalan_lingkungan", roadWidth: 5.5, facing: "Timur", electric: 7700, water: "Sumur Bor", yearBuilt: 2023, condition: "baru",
			sellerName: "Dewata Living Bali", sellerPhone: "081238009900", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: true,
			province: "Bali", city: "Gianyar", district: "Ubud", subdistrict: "Sayan",
			address: "Jl. Raya Sayan Banjar Kutuh, Ubud, Gianyar", lat: -8.5082, lng: 115.2491,
			elev: 214.0, avgElev: 202.0, slope: 9.2, roadDist: 210, riverDist: 380, riverName: "Sungai Ayung",
			floodScore: 15, quakeZone: "Zona Tinggi (Demo)", quakeScore: 68, faultKm: 22.0, faultName: "Back-Arc Thrust Bali (Demo)", landslideScore: 39,
			aqi: 29, density: "rendah", greenPct: 76, noise: "rendah", drainage: "baik", drainDist: 24,
			images: []string{"https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80", "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2021, histImpact: "ringan", histNote: "Elevasi tebing sawah tinggi, aman dari banjir; pantau stabilitas saluran irigasi subak.",
		},
		{
			title: "Villa Modern Berjalan Kaki ke Pantai Canggu",
			description: "Villa investasi premium 7 menit dari Pantai Batu Bolong, desain minimalis Mediterania dengan taman tropis dan kolam renang privat.",
			transaction: "sewa", propType: "villa", price: 540000000, priceUnit: "per_tahun",
			landArea: 320, buildingArea: 220, bedrooms: 3, bathrooms: 3, floors: 1, carport: 2,
			cert: "HGB", roadAccess: "gang_mobil", roadWidth: 5, facing: "Barat", electric: 7700, water: "Sumur Bor", yearBuilt: 2024, condition: "baru",
			sellerName: "Dewata Living Bali", sellerPhone: "081238009900", sourceCode: "internal_demo", verifyStatus: models.VerifyVerified, isFeatured: false,
			province: "Bali", city: "Badung", district: "Kuta Utara", subdistrict: "Canggu",
			address: "Jl. Pantai Batu Bolong Gang Melati No. 3, Canggu", lat: -8.6512, lng: 115.1304,
			elev: 8.8, avgElev: 9.5, slope: 0.8, roadDist: 140, riverDist: 330, riverName: "Tukad Mati / Canggu",
			floodScore: 46, quakeZone: "Zona Tinggi (Demo)", quakeScore: 69, faultKm: 26.5, faultName: "Megathrust Selatan Bali (Demo)", landslideScore: 6,
			aqi: 39, density: "sedang", greenPct: 35, noise: "sedang", drainage: "sedang", drainDist: 28,
			images: []string{"https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80"},
			histYear: 2023, histImpact: "sedang", histNote: "Genangan musiman pada akses gang rendah saat curah hujan puncak (demo).",
		},
	}

	for idx, s := range specs {
		srcID := sources[s.sourceCode]
		var extURL *string
		var postedAt, fetchedAt *time.Time
		if s.externalURL != "" {
			u := s.externalURL
			extURL = &u
			t := now.AddDate(0, 0, -(idx + 2))
			postedAt = &t
			fetchedAt = &t
		}
		var yearBuilt *int64
		if s.yearBuilt > 0 {
			yb := s.yearBuilt
			yearBuilt = &yb
		}
		facing := s.facing
		water := s.water
		wa := "62" + s.sellerPhone[1:]

		p := models.Property{
			UserID:             sellerID,
			SourceID:           &srcID,
			Title:              s.title,
			Slug:               str.Slug(s.title),
			Description:        s.description,
			TransactionType:    s.transaction,
			PropertyType:       s.propType,
			Price:              s.price,
			PriceUnit:          s.priceUnit,
			LandArea:           s.landArea,
			BuildingArea:       s.buildingArea,
			Bedrooms:           s.bedrooms,
			Bathrooms:          s.bathrooms,
			Floors:             s.floors,
			Carport:            s.carport,
			CertificateStatus:  s.cert,
			RoadAccess:         s.roadAccess,
			RoadWidthM:         s.roadWidth,
			Facing:             &facing,
			ElectricityVA:      s.electric,
			WaterSource:        &water,
			YearBuilt:          yearBuilt,
			Condition:          s.condition,
			SellerName:         s.sellerName,
			SellerPhone:        s.sellerPhone,
			SellerWhatsapp:     &wa,
			VerificationStatus: s.verifyStatus,
			ListingStatus:      models.ListingActive,
			IsFeatured:         s.isFeatured,
			IsDemo:             true,
			ExternalURL:        extURL,
			PostedAt:           postedAt,
			FetchedAt:          fetchedAt,
			ViewsCount:         int64(85 + idx*37),
		}
		if err := model.Create(ctx, &p); err != nil {
			return fmt.Errorf("seed property %s: %w", s.title, err)
		}

		for imgIdx, imgURL := range s.images {
			capText := fmt.Sprintf("Foto %d — %s (DATA DEMO)", imgIdx+1, s.city)
			img := models.PropertyImage{
				PropertyID: p.ID,
				URL:        imgURL,
				Caption:    &capText,
				IsPrimary:  imgIdx == 0,
				SortOrder:  int64(imgIdx),
			}
			if err := model.Create(ctx, &img); err != nil {
				return err
			}
		}

		river := s.riverName
		wkt := fmt.Sprintf("POINT(%.6f %.6f)", s.lng, s.lat)
		loc := models.PropertyLocation{
			PropertyID:              p.ID,
			Province:                s.province,
			City:                    s.city,
			District:                s.district,
			Subdistrict:             s.subdistrict,
			Address:                 s.address,
			Latitude:                s.lat,
			Longitude:               s.lng,
			ElevationM:              s.elev,
			SurroundingAvgElevation: s.avgElev,
			SlopeDeg:                s.slope,
			NearestMainRoadM:        s.roadDist,
			NearestRiverM:           s.riverDist,
			RiverName:               &river,
			GeomWKT:                 &wkt,
		}
		if err := model.Create(ctx, &loc); err != nil {
			return err
		}

		side := math.Sqrt(math.Max(float64(s.landArea), 80))
		boundary := models.PropertyBoundary{
			PropertyID:     p.ID,
			PolygonGeoJSON: actions.BuildRectPolygonGeoJSON(s.lat, s.lng, side*0.85, side*1.18),
			AreaSqmCalc:    float64(s.landArea),
			AccuracyNote:   "Perkiraan polygon bidang untuk simulasi visual. Bukan batas ukur resmi BPN.",
			SourceName:     "Smart Property Demo GIS",
			IsDemo:         true,
		}
		if err := model.Create(ctx, &boundary); err != nil {
			return err
		}

		if err := seedAmenities(ctx, p.ID, s); err != nil {
			return err
		}

		if err := seedRiskAndScenarios(ctx, p.ID, s); err != nil {
			return err
		}

		hist := models.HistoricalFlood{
			PropertyID:   p.ID,
			EventYear:    s.histYear,
			LocationNote: fmt.Sprintf("Radius sekitar %s, %s", s.district, s.city),
			ImpactLevel:  s.histImpact,
			SourceName:   "Arsip Simulasi Demo (Referensi BPBD/BNPB)",
			Notes:        s.histNote,
			IsDemo:       true,
		}
		if err := model.Create(ctx, &hist); err != nil {
			return err
		}

		baseSqm := s.price / maxInt64(s.landArea, 50)
		if s.transaction == "sewa" {
			baseSqm = (s.price * 14) / maxInt64(s.landArea, 50)
		}
		years := []int64{2022, 2023, 2024, 2025, 2026}
		factors := []float64{0.78, 0.84, 0.90, 0.95, 1.00}
		for i, yr := range years {
			sqm := int64(float64(baseSqm) * factors[i])
			pr := models.PropertyPrice{
				PropertyID:     p.ID,
				Year:           yr,
				PricePerSqm:    sqm,
				EstimatedTotal: sqm * maxInt64(s.landArea, 50),
				SourceLabel:    "Indeks Harga Pasar (DATA DEMO)",
				IsDemo:         true,
			}
			if err := model.Create(ctx, &pr); err != nil {
				return err
			}
		}

		if s.verifyStatus == models.VerifyVerified {
			note := "Data demo telah ditandai terverifikasi pada seeding awal."
			vLog := models.VerificationLog{
				PropertyID:     p.ID,
				AdminID:        adminID,
				PreviousStatus: models.VerifyPending,
				NewStatus:      models.VerifyVerified,
				Notes:          &note,
			}
			if err := model.Create(ctx, &vLog); err != nil {
				return err
			}
		}
	}

	return nil
}

func seedAmenities(ctx context.Context, propID int64, s demoSpec) error {
	items := []struct {
		cat   string
		name  string
		dist  int64
		dLat  float64
		dLng  float64
		drive int64
	}{
		{"jalan_utama", fmt.Sprintf("Jalan Arteri Utama %s", s.district), s.roadDist, 0.0012, -0.0010, 2},
		{"sekolah", fmt.Sprintf("SDN / SMA Negeri %s", s.district), 450, 0.0032, 0.0021, 5},
		{"rumah_sakit", fmt.Sprintf("RS Umum %s", s.city), 1450, -0.0045, 0.0052, 8},
		{"pasar", fmt.Sprintf("Pasar Tradisional %s", s.subdistrict), 780, 0.0028, -0.0036, 6},
		{"mall", fmt.Sprintf("Pusat Perbelanjaan %s", s.city), 2300, -0.0061, -0.0048, 11},
		{"spbu", fmt.Sprintf("SPBU Pertamina %s", s.district), 620, 0.0019, 0.0041, 4},
		{"tempat_ibadah", fmt.Sprintf("Masjid Agung / Tempat Ibadah %s", s.subdistrict), 340, -0.0015, 0.0018, 3},
		{"stasiun", fmt.Sprintf("Stasiun / Halte Transit %s", s.city), 3100, 0.0074, 0.0029, 14},
		{"terminal", fmt.Sprintf("Terminal Angkutan %s", s.city), 3850, -0.0082, 0.0064, 17},
	}

	for _, it := range items {
		a := models.PropertyAmenity{
			PropertyID:   propID,
			Category:     it.cat,
			Name:         it.name,
			DistanceM:    it.dist,
			Latitude:     s.lat + it.dLat,
			Longitude:    s.lng + it.dLng,
			DriveMinutes: it.drive,
		}
		if err := model.Create(ctx, &a); err != nil {
			return err
		}
	}

	return nil
}

func seedRiskAndScenarios(ctx context.Context, propID int64, s demoSpec) error {
	elevDiff := s.elev - s.avgElev
	elevRel := "relatif setara dengan lingkungan sekitarnya"
	if elevDiff < -1.0 {
		elevRel = "relatif rendah dibandingkan lingkungan sekitarnya"
	} else if elevDiff > 1.0 {
		elevRel = "relatif lebih tinggi dibandingkan lingkungan sekitarnya"
	}

	pros := []string{
		fmt.Sprintf("Akses dekat menuju jalan utama (±%d m) dengan lebar jalan %.1f m", s.roadDist, s.roadWidth),
		fmt.Sprintf("Status legalitas tercatat %s di kawasan %s", s.cert, s.district),
		fmt.Sprintf("Ruang terbuka hijau sekitar %.0f%% dan kualitas udara simulasi AQI %d", s.greenPct, s.aqi),
	}
	cons := []string{
		"Status hukum, IMB/PBG, dan batas tanah tetap harus diverifikasi oleh BPN dan notaris resmi",
	}
	if s.floodScore >= 50 {
		cons = append(cons, fmt.Sprintf("Skor simulasi banjir %d/100 (%s) — jarak ke %s ±%d m", s.floodScore, models.FloodCategory(s.floodScore), s.riverName, s.riverDist))
	}
	if s.quakeScore >= 60 {
		cons = append(cons, fmt.Sprintf("Berada sekitar %.1f km dari %s — disarankan audit struktur tahan gempa", s.faultKm, s.faultName))
	}
	if s.landslideScore >= 40 {
		cons = append(cons, fmt.Sprintf("Kemiringan lereng %.1f° — perlu inspeksi geoteknik & dinding penahan tanah", s.slope))
	}

	prosRaw, _ := json.Marshal(pros)
	consRaw, _ := json.Marshal(cons)

	summary := fmt.Sprintf(
		"Properti ini memiliki akses ±%d m menuju jalan utama di %s, %s. Lokasinya berada pada elevasi %.1f mdpl (%s). Skor simulasi banjir berada di angka %d/100 (%s) dengan kondisi drainase %s. Perlu dilakukan pemeriksaan lebih lanjut terhadap riwayat genangan aktual, sistem drainase, dan dokumen legalitas sebelum transaksi. (Output AI berbasis DATA DEMO.)",
		s.roadDist, s.district, s.city, s.elev, elevRel, s.floodScore, models.FloodCategory(s.floodScore), s.drainage,
	)

	verdict := "Harga berada pada rentang kompetitif terhadap estimasi pasar lokal (simulasi). Lakukan pembandingan minimal 3 listing serupa sebelum negosiasi."
	if s.floodScore >= 65 {
		verdict = "Harga per meter perlu mempertimbangkan faktor risiko genangan musiman dan potensi biaya peninggian struktur/drainase."
	}

	aqi := s.aqi
	faultDist := s.faultKm
	faultName := s.faultName
	risk := models.EnvironmentalRisk{
		PropertyID:            propID,
		FloodScore:            s.floodScore,
		FloodCategory:         models.FloodCategory(s.floodScore),
		EarthquakeZone:        s.quakeZone,
		EarthquakeScore:       s.quakeScore,
		ActiveFaultDistanceKm: &faultDist,
		NearestFaultName:      &faultName,
		LandslideScore:        s.landslideScore,
		LandslideCategory:     models.LandslideCategory(s.landslideScore),
		AirQualityIndex:       &aqi,
		BuildingDensity:       s.density,
		GreenSpacePct:         s.greenPct,
		NoiseLevel:            s.noise,
		DrainageCondition:     s.drainage,
		DrainageDistanceM:     s.drainDist,
		BasinRisk:             s.floodScore >= 55,
		ElevationProfileJSON:  actions.BuildElevationProfileJSON(s.elev, s.avgElev),
		AISummary:             summary,
		AIProsJSON:            string(prosRaw),
		AIConsJSON:            string(consRaw),
		AIPriceVerdict:        verdict,
		DataSource:            "SIMULASI DEMO (Referensi DEMNAS, InaRISK & BMKG)",
		IsDemo:                true,
	}
	if err := model.Create(ctx, &risk); err != nil {
		return err
	}

	mult := float64(s.floodScore) / 50.0
	if mult < 0.45 {
		mult = 0.45
	}
	scenarios := []struct {
		level  string
		label  string
		min    int64
		max    int64
		radius float64
		note   string
	}{
		{"ringan", "Genangan Ringan", int64(8 * mult), int64(22 * mult), 110 * mult, "Genangan terbatas di tepi jalan dan titik drainase tersumbat (SIMULASI DEMO)."},
		{"sedang", "Banjir Sedang", int64(22 * mult), int64(50 * mult), 210 * mult, "Meluas ke koridor aliran air & pekarangan elevasi rendah (SIMULASI DEMO)."},
		{"tinggi", "Banjir Tinggi", int64(50 * mult), int64(95 * mult), 340 * mult, "Potensi luapan sungai besar/hujan ekstrem berkepanjangan (SIMULASI DEMO)."},
		{"ekstrem", "Skenario Ekstrem", int64(95 * mult), int64(175 * mult), 480 * mult, "Pemodelan ilustrasi skenario curah hujan ekstrem 100 tahunan (SIMULASI DEMO)."},
	}

	for i, sc := range scenarios {
		offsetLat := -0.0004 * float64(i+1)
		offsetLng := 0.0003 * float64(i+1)
		if s.floodScore < 25 {
			offsetLat = -0.0018
			offsetLng = 0.0016
		}
		row := models.FloodScenario{
			PropertyID:      propID,
			Level:           sc.level,
			Label:           sc.label,
			DepthCmMin:      maxInt64(5, sc.min),
			DepthCmMax:      maxInt64(15, sc.max),
			AffectedRadiusM: maxInt64(75, int64(sc.radius)),
			RiskNote:        sc.note,
			PolygonGeoJSON:  actions.BuildCirclePolygonGeoJSON(s.lat+offsetLat, s.lng+offsetLng, math.Max(75, sc.radius), 24),
			IsDemo:          true,
		}
		if err := model.Create(ctx, &row); err != nil {
			return err
		}
	}

	return nil
}

func maxInt64(a, b int64) int64 {
	if a > b {
		return a
	}
	return b
}
