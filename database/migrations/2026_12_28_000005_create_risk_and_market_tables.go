package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createEnvironmentalRisksTable(ctx context.Context) error {
	return schema.Create(ctx, "environmental_risks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Unique().Constrained().CascadeOnDelete()
		table.Integer("flood_score")
		table.String("flood_category")
		table.String("earthquake_zone")
		table.Integer("earthquake_score").Default(40)
		table.Double("active_fault_distance_km").Nullable()
		table.String("nearest_fault_name").Nullable()
		table.Integer("landslide_score").Default(15)
		table.String("landslide_category").Default("Rendah")
		table.Integer("air_quality_index").Nullable()
		table.String("building_density").Default("sedang")
		table.Double("green_space_pct").Default(25)
		table.String("noise_level").Default("sedang")
		table.String("drainage_condition").Default("sedang")
		table.Integer("drainage_distance_m").Default(50)
		table.Boolean("basin_risk").Default(false)
		table.Text("elevation_profile_json")
		table.Text("ai_summary")
		table.Text("ai_pros_json")
		table.Text("ai_cons_json")
		table.Text("ai_price_verdict")
		table.String("data_source")
		table.Boolean("is_demo").Default(true)
		table.Timestamps()

		table.Index("flood_score")
		table.Index("landslide_score")
	})
}

func createFloodScenariosTable(ctx context.Context) error {
	return schema.Create(ctx, "flood_scenarios", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.String("level")
		table.String("label")
		table.Integer("depth_cm_min")
		table.Integer("depth_cm_max")
		table.Integer("affected_radius_m")
		table.Text("risk_note")
		table.Text("polygon_geojson")
		table.Boolean("is_demo").Default(true)
		table.Timestamps()

		table.Unique("property_id", "level")
	})
}

func createHistoricalFloodsTable(ctx context.Context) error {
	return schema.Create(ctx, "historical_floods", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.Integer("event_year")
		table.String("location_note")
		table.String("impact_level")
		table.String("source_name")
		table.Text("notes")
		table.Boolean("is_demo").Default(true)
		table.Timestamps()

		table.Index("property_id", "event_year")
	})
}

func createPropertyPricesTable(ctx context.Context) error {
	return schema.Create(ctx, "property_prices", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.Integer("year")
		table.BigInteger("price_per_sqm")
		table.BigInteger("estimated_total")
		table.String("source_label")
		table.Boolean("is_demo").Default(true)
		table.Timestamps()

		table.Unique("property_id", "year")
	})
}
