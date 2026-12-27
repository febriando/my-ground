package factories

import (
	"go.laravel.com/factory"
	"go.laravel.com/str"

	"app/models"
)

var Property = factory.New(func(fake *factory.Faker) models.Property {
	title := fake.Sentence()
	return models.Property{
		Title:              title,
		Slug:               str.Slug(title) + "-" + fake.UUID()[:8],
		Description:        fake.Paragraph(),
		TransactionType:    "jual",
		PropertyType:       "rumah",
		Price:              1500000000,
		PriceUnit:          "total",
		LandArea:           160,
		BuildingArea:       180,
		Bedrooms:           3,
		Bathrooms:          2,
		Floors:             2,
		Carport:            1,
		CertificateStatus:  "SHM",
		RoadAccess:         "jalan_lingkungan",
		RoadWidthM:         7,
		ElectricityVA:      2200,
		Condition:          "terawat",
		SellerName:         fake.Name(),
		SellerPhone:        "081260009999",
		VerificationStatus: models.VerifyPending,
		ListingStatus:      models.ListingActive,
		IsFeatured:         false,
		IsDemo:             true,
	}
})
