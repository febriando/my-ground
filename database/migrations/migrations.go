package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_sessions_table", Run: createSessionsTable},
	{Name: "0001_01_01_000002_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000003_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_28_000001_add_profile_columns_to_users_table", Run: addProfileColumnsToUsersTable},
	{Name: "2026_12_28_000002_create_property_sources_table", Run: createPropertySourcesTable},
	{Name: "2026_12_28_000003_create_properties_table", Run: createPropertiesTable},
	{Name: "2026_12_28_000004_create_property_images_table", Run: createPropertyImagesTable},
	{Name: "2026_12_28_000005_create_property_locations_table", Run: createPropertyLocationsTable},
	{Name: "2026_12_28_000006_create_property_boundaries_table", Run: createPropertyBoundariesTable},
	{Name: "2026_12_28_000007_create_property_amenities_table", Run: createPropertyAmenitiesTable},
	{Name: "2026_12_28_000008_create_environmental_risks_table", Run: createEnvironmentalRisksTable},
	{Name: "2026_12_28_000009_create_flood_scenarios_table", Run: createFloodScenariosTable},
	{Name: "2026_12_28_000010_create_historical_floods_table", Run: createHistoricalFloodsTable},
	{Name: "2026_12_28_000011_create_property_prices_table", Run: createPropertyPricesTable},
	{Name: "2026_12_28_000012_create_favorites_table", Run: createFavoritesTable},
	{Name: "2026_12_28_000013_create_property_comparisons_table", Run: createPropertyComparisonsTable},
	{Name: "2026_12_28_000014_create_verification_logs_table", Run: createVerificationLogsTable},
	{Name: "2026_12_28_000015_enable_postgis_geometry", Run: enablePostgisAndGeoMeta},
}
