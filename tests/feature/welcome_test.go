package feature_test

import (
	"testing"

	"app/tests"
)

func TestHomePageRendersSmartProperty(t *testing.T) {
	client := tests.New(t)

	response := client.Get("/")
	response.AssertOK()
	response.AssertInertia("Home")
}
