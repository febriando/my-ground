package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

func enablePostgisAndGeoMeta(ctx context.Context) error {
	if err := schema.Alter(ctx, "environmental_risks", func(table *schema.Blueprint) {
		table.String("geo_data_mode").Default("demo")
		table.Timestamp("geo_synced_at").Nullable()
	}); err != nil {
		return err
	}

	// Enable PostGIS spatial columns & GiST indexes only on PostgreSQL.
	if db.From(ctx).Dialect() != db.Postgres {
		return nil
	}

	statements := []string{
		`CREATE EXTENSION IF NOT EXISTS postgis`,
		`ALTER TABLE property_locations ADD COLUMN IF NOT EXISTS geom geometry(Point, 4326)`,
		`UPDATE property_locations SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326) WHERE geom IS NULL`,
		`CREATE INDEX IF NOT EXISTS property_locations_geom_gix ON property_locations USING GIST (geom)`,
		`ALTER TABLE property_boundaries ADD COLUMN IF NOT EXISTS geom geometry(Polygon, 4326)`,
		`CREATE INDEX IF NOT EXISTS property_boundaries_geom_gix ON property_boundaries USING GIST (geom)`,
		`ALTER TABLE flood_scenarios ADD COLUMN IF NOT EXISTS geom geometry(Polygon, 4326)`,
		`CREATE INDEX IF NOT EXISTS flood_scenarios_geom_gix ON flood_scenarios USING GIST (geom)`,
	}

	for _, stmt := range statements {
		if _, err := db.Exec(ctx, stmt); err != nil {
			return err
		}
	}

	return nil
}
