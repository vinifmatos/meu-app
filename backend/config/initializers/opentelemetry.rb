require "opentelemetry/sdk"
require "opentelemetry/instrumentation/all"
require "opentelemetry-exporter-otlp"

OpenTelemetry::SDK.configure do |c|
  c.service_name = "meu-app-backend"
  c.use_all # Isto habilita todas as instrumentações instaladas (Rails, PG, Redis, Rack, etc.)
end
