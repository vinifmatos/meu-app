Sentry.init do |config|
  config.dsn = ENV["SENTRY_DSN"]
  config.breadcrumbs_logger = [ :active_support_logger, :http_logger ]

  # Performance monitoring
  config.traces_sample_rate = ENV.fetch("SENTRY_TRACES_SAMPLE_RATE", 1.0).to_f

  # Profiling
  config.profiles_sample_rate = ENV.fetch("SENTRY_PROFILES_SAMPLE_RATE", 1.0).to_f

  # Filtros de segurança para dados sensíveis
  filter = ActiveSupport::ParameterFilter.new(Rails.application.config.filter_parameters)
  config.before_send = lambda do |event, hint|
    filter.filter(event.to_hash)
  end

  # Habilitar apenas em produção ou se o DSN estiver presente
  config.enabled_environments = %w[production preview staging]
end
