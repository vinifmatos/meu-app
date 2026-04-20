class Api::V1::ConfigController < ApplicationController
  skip_before_action :carregar_usuario_atual, only: :show
  skip_before_action :autenticar_usuario!, only: :show

  def show
    config = {
      app_name: Rails.application.class.module_parent_name,
      version: Version.to_s,
      api_version: Version.api_version,
      environment: Rails.env,
      otel_exporter_otlp_endpoint: ENV["OTEL_EXPORTER_OTLP_ENDPOINT_FRONTEND"],
      otel_service_name: "meu-app-frontend",
      posthog_key: ENV["POSTHOG_KEY"],
      posthog_host: ENV["POSTHOG_HOST"]
    }

    render_json_success(template: nil, data: config)
  end
end
