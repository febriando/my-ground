package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createPropertySourcesTable(ctx context.Context) error {
	return schema.Create(ctx, "property_sources", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("code").Unique()
		table.String("source_type")
		table.String("updated_at_source")
		table.String("resolution")
		table.String("coverage_area")
		table.String("accuracy_level")
		table.Text("limitations")
		table.String("api_status").Default("demo")
		table.String("source_url").Nullable()
		table.Timestamps()
	})
}
