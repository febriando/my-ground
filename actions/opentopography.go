package actions

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
)

type OpenTopoReport struct {
	Status       string      `json:"status"`
	Message      string      `json:"message,omitempty"`
	DEMType      string      `json:"dem_type"`
	Resolution   string      `json:"resolution"`
	CenterElevM  float64     `json:"center_elevation_m"`
	MinElevM     float64     `json:"min_elevation_m"`
	MaxElevM     float64     `json:"max_elevation_m"`
	AvgElevM     float64     `json:"avg_elevation_m"`
	ReliefM      float64     `json:"relief_m"`
	SlopeDeg     float64     `json:"slope_deg"`
	SlopePct     float64     `json:"slope_pct"`
	NCols        int         `json:"ncols"`
	NRows        int         `json:"nrows"`
	Bounds       [4]float64  `json:"bounds"`
	Grid         [][]float64 `json:"grid"`
	EWProfile    []ElevationPoint `json:"ew_profile"`
	SourceName   string      `json:"source_name"`
	FetchedAt    string      `json:"fetched_at"`
}

var (
	topoBaseURL = "https://portal.opentopography.org/API/globaldem"
	topoCacheMu sync.RWMutex
	topoCache   = map[string]struct {
		report    OpenTopoReport
		expiresAt time.Time
	}{}
	topoTTL = 24 * time.Hour
)

var AllowedDEMTypes = map[string]string{
	"COP30":   "Copernicus Global DSM (30m)",
	"SRTMGL1": "SRTM GL1 Global (30m)",
	"AW3D30":  "ALOS World 3D (30m)",
	"NASADEM": "NASA DEM Global (30m)",
	"COP90":   "Copernicus Global DSM (90m)",
}

func FetchOpenTopography(ctx context.Context, lat, lng float64, demType, apiKey string, refresh bool) OpenTopoReport {
	dem := strings.ToUpper(strings.TrimSpace(demType))
	label, ok := AllowedDEMTypes[dem]
	if !ok {
		dem = "COP30"
		label = AllowedDEMTypes[dem]
	}

	now := time.Now().UTC().Format(time.RFC3339)
	base := OpenTopoReport{
		DEMType:    dem,
		Resolution: label,
		SourceName: "OpenTopography Global DEM API",
		FetchedAt:  now,
	}

	if strings.TrimSpace(apiKey) == "" {
		base.Status = "not_configured"
		base.Message = "OPENTOPOGRAPHY_API_KEY belum diatur di .env."
		return base
	}

	cacheKey := fmt.Sprintf("%.4f,%.4f,%s", lat, lng, dem)
	if !refresh {
		topoCacheMu.RLock()
		if entry, exists := topoCache[cacheKey]; exists && time.Now().Before(entry.expiresAt) {
			topoCacheMu.RUnlock()
			return entry.report
		}
		topoCacheMu.RUnlock()
	}

	report := FetchOpenTopographyFromURL(ctx, topoBaseURL, lat, lng, dem, apiKey)
	if report.Status == "live" {
		topoCacheMu.Lock()
		topoCache[cacheKey] = struct {
			report    OpenTopoReport
			expiresAt time.Time
		}{report: report, expiresAt: time.Now().Add(topoTTL)}
		topoCacheMu.Unlock()
	}
	return report
}

func FetchOpenTopographyFromURL(ctx context.Context, baseURL string, lat, lng float64, demType, apiKey string) OpenTopoReport {
	now := time.Now().UTC().Format(time.RFC3339)
	label := AllowedDEMTypes[demType]
	if label == "" {
		label = demType
	}

	// ~0.6 km half-width (~1.2 km x 1.2 km patch) — ~40x40 cells at 30m resolution.
	const halfKm = 0.6
	dLat := halfKm / 111.32
	cosLat := math.Cos(lat * math.Pi / 180.0)
	if math.Abs(cosLat) < 0.01 {
		cosLat = 0.01
	}
	dLng := halfKm / (111.32 * cosLat)

	south := lat - dLat
	north := lat + dLat
	west := lng - dLng
	east := lng + dLng

	endpoint := fmt.Sprintf(
		"%s?demtype=%s&south=%.6f&north=%.6f&west=%.6f&east=%.6f&outputFormat=AAIGrid&API_Key=%s",
		baseURL, demType, south, north, west, east, apiKey,
	)

	report := OpenTopoReport{
		Status:     "error",
		DEMType:    demType,
		Resolution: label,
		Bounds:     [4]float64{round6(south), round6(west), round6(north), round6(east)},
		SourceName: "OpenTopography Global DEM API",
		FetchedAt:  now,
		Grid:       [][]float64{},
		EWProfile:  []ElevationPoint{},
	}

	client := &http.Client{Timeout: 15 * time.Second}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		report.Message = err.Error()
		return report
	}
	req.Header.Set("User-Agent", "SmartProperty-GIS-App/1.0")

	resp, err := client.Do(req)
	if err != nil {
		report.Message = fmt.Sprintf("Gagal menghubungi OpenTopography: %v", err)
		return report
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		report.Message = err.Error()
		return report
	}
	if resp.StatusCode != http.StatusOK {
		msg := strings.TrimSpace(string(body))
		if len(msg) > 160 {
			msg = msg[:160]
		}
		report.Message = fmt.Sprintf("HTTP %d dari OpenTopography: %s", resp.StatusCode, msg)
		return report
	}

	parsed, err := ParseAAIGrid(string(body), lat)
	if err != nil {
		report.Message = err.Error()
		return report
	}

	report.Status = "live"
	report.CenterElevM = parsed.centerElev
	report.MinElevM = parsed.minElev
	report.MaxElevM = parsed.maxElev
	report.AvgElevM = parsed.avgElev
	report.ReliefM = round1(parsed.maxElev - parsed.minElev)
	report.SlopeDeg = parsed.slopeDeg
	report.SlopePct = parsed.slopePct
	report.NCols = parsed.ncols
	report.NRows = parsed.nrows
	report.Grid = parsed.grid
	report.EWProfile = parsed.ewProfile
	return report
}

type parsedAAI struct {
	ncols      int
	nrows      int
	centerElev float64
	minElev    float64
	maxElev    float64
	avgElev    float64
	slopeDeg   float64
	slopePct   float64
	grid       [][]float64
	ewProfile  []ElevationPoint
}

func ParseAAIGrid(raw string, lat float64) (parsedAAI, error) {
	scanner := bufio.NewScanner(strings.NewReader(raw))
	scanner.Buffer(make([]byte, 64*1024), 4*1024*1024)

	var ncols, nrows int
	cellsize := 0.0002777778
	nodata := -9999.0
	grid := make([][]float64, 0)

	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) == 2 {
			key := strings.ToLower(fields[0])
			switch key {
			case "ncols":
				ncols, _ = strconv.Atoi(fields[1])
				continue
			case "nrows":
				nrows, _ = strconv.Atoi(fields[1])
				continue
			case "xllcorner", "yllcorner", "xllcenter", "yllcenter":
				continue
			case "cellsize":
				if v, err := strconv.ParseFloat(fields[1], 64); err == nil && v > 0 {
					cellsize = v
				}
				continue
			case "nodata_value":
				if v, err := strconv.ParseFloat(fields[1], 64); err == nil {
					nodata = v
				}
				continue
			}
		}

		row := make([]float64, 0, len(fields))
		for _, tok := range fields {
			v, err := strconv.ParseFloat(tok, 64)
			if err != nil {
				continue
			}
			row = append(row, v)
		}
		if len(row) > 0 {
			grid = append(grid, row)
		}
	}

	if len(grid) == 0 || len(grid[0]) == 0 {
		return parsedAAI{}, fmt.Errorf("format AAIGrid dari OpenTopography tidak memiliki sel elevasi valid")
	}
	if nrows == 0 {
		nrows = len(grid)
	}
	if ncols == 0 {
		ncols = len(grid[0])
	}

	minV := math.Inf(1)
	maxV := math.Inf(-1)
	sum := 0.0
	count := 0
	for r := range grid {
		for c := range grid[r] {
			v := grid[r][c]
			if math.Abs(v-nodata) < 0.01 {
				continue
			}
			if v < minV {
				minV = v
			}
			if v > maxV {
				maxV = v
			}
			sum += v
			count++
		}
	}
	if count == 0 {
		return parsedAAI{}, fmt.Errorf("seluruh sel AAIGrid bernilai NODATA")
	}

	cr := len(grid) / 2
	cc := len(grid[cr]) / 2
	centerElev := grid[cr][cc]
	if math.Abs(centerElev-nodata) < 0.01 {
		centerElev = sum / float64(count)
	}

	// Calculate real central-difference slope in degrees & percent using cell size in meters.
	dxM := cellsize * 111320.0 * math.Max(0.1, math.Cos(lat*math.Pi/180.0))
	dyM := cellsize * 111320.0
	slopeDeg, slopePct := 0.0, 0.0
	if cr > 0 && cr < len(grid)-1 && cc > 0 && cc < len(grid[cr])-1 {
		dzdx := (grid[cr][cc+1] - grid[cr][cc-1]) / (2 * dxM)
		dzdy := (grid[cr+1][cc] - grid[cr-1][cc]) / (2 * dyM)
		grad := math.Sqrt(dzdx*dzdx + dzdy*dzdy)
		slopePct = round1(grad * 100.0)
		slopeDeg = round1(math.Atan(grad) * (180.0 / math.Pi))
	}

	// Build E–W profile along center row (max ~15 sampled points).
	centerRow := grid[cr]
	step := max(1, len(centerRow)/14)
	profile := make([]ElevationPoint, 0)
	for c := 0; c < len(centerRow); c += step {
		v := centerRow[c]
		if math.Abs(v-nodata) < 0.01 {
			continue
		}
		distM := int64(math.Round(float64(c-cc) * dxM))
		lbl := fmt.Sprintf("%+dm", distM)
		if distM == 0 {
			lbl = "Lokasi"
		}
		profile = append(profile, ElevationPoint{
			DistanceM:  distM,
			ElevationM: round1(v),
			Label:      lbl,
		})
	}

	// Downsample matrix to at most 24x24 for lightweight JSON heatmap rendering.
	rStep := max(1, len(grid)/24)
	cStep := max(1, len(grid[0])/24)
	small := make([][]float64, 0, 24)
	for r := 0; r < len(grid); r += rStep {
		sRow := make([]float64, 0, 24)
		for c := 0; c < len(grid[r]); c += cStep {
			v := grid[r][c]
			if math.Abs(v-nodata) < 0.01 {
				v = sum / float64(count)
			}
			sRow = append(sRow, round1(v))
		}
		small = append(small, sRow)
	}

	return parsedAAI{
		ncols:      ncols,
		nrows:      nrows,
		centerElev: round1(centerElev),
		minElev:    round1(minV),
		maxElev:    round1(maxV),
		avgElev:    round1(sum / float64(count)),
		slopeDeg:   slopeDeg,
		slopePct:   slopePct,
		grid:       small,
		ewProfile:  profile,
	}, nil
}
