package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPropertyImagesTable(ctx context.Context) error {
	return schema.Create(ctx, "property_images", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.String("url")
		table.String("caption").Nullable()
		table.Boolean("is_primary").Default(false)
		table.Integer("sort_order").Default(0)
		table.Timestamps()

		table.Index("property_id", "sort_order")
	})
}

func createPropertyLocationsTable(ctx context.Context) error {
	return schema.Create(ctx, "property_locations", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Unique().Constrained().CascadeOnDelete()
		table.String("province")
		table.String("city")
		table.String("district")
		table.String("subdistrict")
		table.Text("address")
		table.String("postal_code").Nullable()
		table.Double("latitude")
		table.Double("longitude")
		table.Double("elevation_m").Default(0)
		table.Double("surrounding_avg_elevation_m").Default(0)
		table.Double("slope_deg").Default(0)
		table.Integer("nearest_main_road_m").Default(0)
		table.Integer("nearest_river_m").Default(0)
		table.String("river_name").Nullable()
		table.Text("geom_wkt").Nullable()
		table.Timestamps()

		table.Index("province", "city")
		table.Index("latitude", "longitude")
	})
}

func createPropertyBoundariesTable(ctx context.Context) error {
	return schema.Create(ctx, "property_boundaries", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Unique().Constrained().CascadeOnDelete()
		table.Text("polygon_geojson")
		table.Double("area_sqm_calc").Default(0)
		table.String("accuracy_note")
		table.String("source_name")
		table.Boolean("is_demo").Default(true)
		table.Timestamps()
	})
}

func createPropertyAmenitiesTable(ctx context.Context) error {
	return schema.Create(ctx, "property_amenities", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.String("category")
		table.String("name")
		table.Integer("distance_m")
		table.Double("latitude")
		table.Double("longitude")
		table.Integer("drive_minutes").Default(5)
		table.Timestamps()

		table.Index("property_id", "category")
	})
}
