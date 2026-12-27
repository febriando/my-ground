package models

import (
	"time"

	"go.laravel.com/model"
)

type PropertySource struct {
	model.Model

	ID              int64     `json:"id"`
	Name            string    `json:"name"`
	Code            string    `json:"code"`
	SourceType      string    `json:"source_type"`
	UpdatedAtSource string    `json:"updated_at_source"`
	Resolution      string    `json:"resolution"`
	CoverageArea    string    `json:"coverage_area"`
	AccuracyLevel   string    `json:"accuracy_level"`
	Limitations     string    `json:"limitations"`
	APIStatus       string    `json:"api_status" db:",default"`
	SourceURL       *string   `json:"source_url"`
	CreatedAt       time.Time `json:"created_at"`
	UpdatedAt       time.Time `json:"updated_at"`
}
