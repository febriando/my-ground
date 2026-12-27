package models

import (
	"time"

	"go.laravel.com/model"
)

type Favorite struct {
	model.Model

	ID         int64     `json:"id"`
	UserID     int64     `json:"user_id"`
	PropertyID int64     `json:"property_id"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`

	Property *Property `json:"property,omitzero" model:"belongs_to"`
}

type PropertyComparison struct {
	model.Model

	ID         int64     `json:"id"`
	UserID     *int64    `json:"user_id"`
	SessionKey *string   `json:"session_key"`
	PropertyID int64     `json:"property_id"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`

	Property *Property `json:"property,omitzero" model:"belongs_to"`
}

type VerificationLog struct {
	model.Model

	ID             int64     `json:"id"`
	PropertyID     int64     `json:"property_id"`
	AdminID        int64     `json:"admin_id"`
	PreviousStatus string    `json:"previous_status"`
	NewStatus      string    `json:"new_status"`
	Notes          *string   `json:"notes"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`

	Property *Property `json:"property,omitzero" model:"belongs_to"`
	Admin    *User     `json:"admin,omitzero" model:"belongs_to,foreign_key=admin_id"`
}
