package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createFavoritesTable(ctx context.Context) error {
	return schema.Create(ctx, "favorites", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.Timestamps()

		table.Unique("user_id", "property_id")
	})
}

func createPropertyComparisonsTable(ctx context.Context) error {
	return schema.Create(ctx, "property_comparisons", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Nullable().References("users").CascadeOnDelete()
		table.String("session_key").Nullable()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.Timestamps()

		table.Index("user_id")
		table.Index("session_key")
	})
}

func createVerificationLogsTable(ctx context.Context) error {
	return schema.Create(ctx, "verification_logs", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("property_id").Constrained().CascadeOnDelete()
		table.ForeignID("admin_id").References("users").CascadeOnDelete()
		table.String("previous_status")
		table.String("new_status")
		table.Text("notes").Nullable()
		table.Timestamps()

		table.Index("property_id", "created_at")
	})
}
