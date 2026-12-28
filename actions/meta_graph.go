package actions

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
)

type MetaSyncResult struct {
	Status   string `json:"status"`
	Message  string `json:"message"`
	Imported int    `json:"imported"`
}

// SyncAuthorizedMetaPage imports posts only from an authorized Meta Graph API page.
// It never scrapes private content or bypasses Meta access restrictions.
func SyncAuthorizedMetaPage(ctx context.Context, adminUserID int64, accessToken, pageID string) (MetaSyncResult, error) {
	if strings.TrimSpace(accessToken) == "" || strings.TrimSpace(pageID) == "" {
		return MetaSyncResult{
			Status:  "not_configured",
			Message: "Integrasi otomatis dinonaktifkan: META_GRAPH_ACCESS_TOKEN dan META_PAGE_ID belum diatur di .env. Gunakan Input Manual Facebook atau impor CSV legal.",
		}, nil
	}

	endpoint := fmt.Sprintf(
		"https://graph.facebook.com/v21.0/%s/posts?fields=id,message,created_time,permalink_url,full_picture&limit=10&access_token=%s",
		url.PathEscape(pageID),
		url.QueryEscape(accessToken),
	)

	client := &http.Client{Timeout: 10 * time.Second}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return MetaSyncResult{}, err
	}
	resp, err := client.Do(req)
	if err != nil {
		return MetaSyncResult{
			Status:  "error",
			Message: fmt.Sprintf("Gagal menghubungi Meta Graph API: %v", err),
		}, nil
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
	if err != nil {
		return MetaSyncResult{}, err
	}
	if resp.StatusCode != http.StatusOK {
		return MetaSyncResult{
			Status:  "error",
			Message: fmt.Sprintf("Meta Graph API mengembalikan HTTP %d. Pastikan token memiliki izin pages_read_engagement.", resp.StatusCode),
		}, nil
	}

	var parsed struct {
		Data []struct {
			ID           string `json:"id"`
			Message      string `json:"message"`
			PermalinkURL string `json:"permalink_url"`
			FullPicture  string `json:"full_picture"`
		} `json:"data"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return MetaSyncResult{
			Status:  "error",
			Message: "Format respons Meta Graph API tidak valid.",
		}, nil
	}

	var srcID *int64
	if src, err := model.Query[models.PropertySource]().WhereEq("code", "facebook_manual").First(ctx); err == nil {
		srcID = &src.ID
	}

	imported := 0
	now := date.Now(ctx)
	for _, post := range parsed.Data {
		msg := strings.TrimSpace(post.Message)
		if msg == "" {
			continue
		}
		if post.PermalinkURL != "" {
			exists, _ := model.Query[models.Property]().WhereEq("external_url", post.PermalinkURL).Exists(ctx)
			if exists {
				continue
			}
		}

		title := msg
		if len(title) > 90 {
			title = title[:87] + "..."
		}
		slug, err := UniquePropertySlug(ctx, title)
		if err != nil {
			continue
		}

		ext := post.PermalinkURL
		p := models.Property{
			UserID:             adminUserID,
			SourceID:           srcID,
			Title:              title,
			Slug:               slug,
			Description:        msg,
			TransactionType:    "jual",
			PropertyType:       "rumah",
			Price:              1000000000,
			PriceUnit:          "total",
			LandArea:           100,
			BuildingArea:       0,
			Floors:             1,
			CertificateStatus:  "SHM",
			RoadAccess:         "jalan_lingkungan",
			RoadWidthM:         6,
			Condition:          "terawat",
			SellerName:         "Facebook Page Resmi",
			SellerPhone:        "081200000000",
			VerificationStatus: models.VerifyPending,
			ListingStatus:      models.ListingActive,
			IsDemo:             false,
			ExternalURL:        &ext,
			PostedAt:           &now,
			FetchedAt:          &now,
		}
		if err := model.Create(ctx, &p); err != nil {
			continue
		}

		imgURL := post.FullPicture
		if imgURL == "" {
			imgURL = "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80"
		}
		capText := "Sumber: Facebook Graph API (Belum Diverifikasi)"
		_ = model.Create(ctx, &models.PropertyImage{
			PropertyID: p.ID,
			URL:        imgURL,
			Caption:    &capText,
			IsPrimary:  true,
		})

		loc := models.PropertyLocation{
			PropertyID:              p.ID,
			Province:                "Belum Ditentukan",
			City:                    "Belum Ditentukan",
			District:                "Belum Ditentukan",
			Subdistrict:             "Belum Ditentukan",
			Address:                 "Lengkapi alamat & koordinat setelah verifikasi admin.",
			Latitude:                3.5897,
			Longitude:               98.6738,
			ElevationM:              24,
			SurroundingAvgElevation: 24,
			NearestMainRoadM:        150,
			NearestRiverM:           500,
		}
		if err := model.Create(ctx, &loc); err == nil {
			_ = SeedDefaultAnalysisForProperty(ctx, &p, &loc, 32, true)
		}
		imported++
	}

	return MetaSyncResult{
		Status:   "synced",
		Message:  fmt.Sprintf("%d postingan resmi Facebook Page diimpor (status: Belum Diverifikasi).", imported),
		Imported: imported,
	}, nil
}
