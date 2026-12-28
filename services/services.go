package services

import (
	"context"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	AIConfigured         bool
	AIProvider           string
	MetaAccessToken      string
	MetaPageID           string
	OpenTopographyAPIKey string
}

func New(env *config.Env, app *laravel.App) Services {
	provider := strings.TrimSpace(env.String("AI_PROVIDER"))
	hasKey := env.String("OPENAI_API_KEY") != "" ||
		env.String("ANTHROPIC_API_KEY") != "" ||
		env.String("GEMINI_API_KEY") != "" ||
		env.String("LARAVEL_CLOUD_API_KEY") != ""

	return Services{
		AIConfigured:         hasKey,
		AIProvider:           provider,
		MetaAccessToken:      strings.TrimSpace(env.String("META_GRAPH_ACCESS_TOKEN")),
		MetaPageID:           strings.TrimSpace(env.String("META_PAGE_ID")),
		OpenTopographyAPIKey: strings.TrimSpace(env.String("OPENTOPOGRAPHY_API_KEY")),
	}
}

func (s *Services) MetaConfigured() bool {
	return s.MetaAccessToken != "" && s.MetaPageID != ""
}

func (s *Services) OpenTopographyConfigured() bool {
	return s.OpenTopographyAPIKey != ""
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
