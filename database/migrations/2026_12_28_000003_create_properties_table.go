package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPropertiesTable(ctx context.Context) error {
	return schema.Create(ctx, "properties", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("source_id").Nullable().References("property_sources").NullOnDelete()
		table.String("title")
		table.String("slug").Unique()
		table.Text("description")
		table.String("transaction_type").Default("jual")
		table.String("property_type")
		table.BigInteger("price")
		table.String("price_unit").Default("total")
		table.Integer("land_area")
		table.Integer("building_area").Default(0)
		table.Integer("bedrooms").Default(0)
		table.Integer("bathrooms").Default(0)
		table.Integer("floors").Default(1)
		table.Integer("carport").Default(0)
		table.String("certificate_status")
		table.String("road_access").Default("jalan_lingkungan")
		table.Double("road_width_m").Default(6)
		table.String("facing").Nullable()
		table.Integer("electricity_va").Default(0)
		table.String("water_source").Nullable()
		table.Integer("year_built").Nullable()
		table.String("condition").Default("terawat")
		table.String("video_url").Nullable()
		table.String("seller_name")
		table.String("seller_phone")
		table.String("seller_whatsapp").Nullable()
		table.String("verification_status").Default("belum_diverifikasi")
		table.String("listing_status").Default("aktif")
		table.Boolean("is_featured").Default(false)
		table.Boolean("is_demo").Default(true)
		table.String("external_url").Nullable()
		table.Timestamp("posted_at").Nullable()
		table.Timestamp("fetched_at").Nullable()
		table.Integer("views_count").Default(0)
		table.Timestamps()

		table.Index("listing_status", "transaction_type", "property_type")
		table.Index("verification_status")
		table.Index("is_featured")
		table.Index("price")
	})
}
