package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addProfileColumnsToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("role").Default("buyer")
		table.String("phone").Nullable()
		table.String("agency_name").Nullable()
		table.Boolean("is_active").Default(true)

		table.Index("role")
	})
}
