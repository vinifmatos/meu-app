require 'rails_helper'

RSpec.describe "Rack::Attack", type: :request do
  include ActiveSupport::Testing::TimeHelpers

  before do
    # Força o Rack::Attack a usar um cache isolado e limpa o cache global do Rails
    Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new
    Rails.cache.clear

    Rack::Attack.enabled = true
    BanimentoIp.delete_all
  end

  after do
    Rack::Attack.enabled = false
  end

  let(:login_params) { { data: { auth: { username: 'test', password: '123' } } }.to_json }
  let(:headers) { {
    'CONTENT_TYPE' => 'application/json',
    'ACCEPT' => 'application/json',
    'REMOTE_ADDR' => '127.0.0.1'
  } }

  describe "Throttle login attempts" do
    it "throttles by IP after 5 attempts to login path" do
      5.times do
        post(api_v1_auth_login_path, params: login_params, headers: headers)
      end

      post(api_v1_auth_login_path, params: login_params, headers: headers)
      expect(response).to have_http_status(:too_many_requests)
    end
  end

  describe "Fail2Ban & Permanent Ban" do
    it "permanently bans IP after accessing a malicious path (.env)" do
      # 1ª tentativa: Acessa caminho crítico
      get "/.env", headers: headers

      # Verifica se foi criado no banco
      expect(BanimentoIp.exists?(ip: '127.0.0.1')).to be_truthy

      # 2ª tentativa: Deve ser bloqueado permanentemente (403)
      get api_v1_config_path, headers: headers
      expect(response).to have_http_status(:forbidden)
      expect(JSON.parse(response.body)['message']).to include("permanentemente bloqueado")
    end

    it "bans IP after multiple throttle violations in login" do
      # O Fail2Ban está configurado com maxretry: 3 no throttled_responder

      # 1ª violação de throttle
      5.times { post api_v1_auth_login_path, params: login_params, headers: headers }
      post api_v1_auth_login_path, params: login_params, headers: headers
      expect(response.status).to eq(429)
      travel 30.seconds

      # 2ª violação de throttle
      5.times { post api_v1_auth_login_path, params: login_params, headers: headers }
      post api_v1_auth_login_path, params: login_params, headers: headers
      expect(response.status).to eq(429)
      travel 30.seconds

      # 3ª violação de throttle: esta requisição dispara o Fail2Ban.filter { true }
      5.times { post api_v1_auth_login_path, params: login_params, headers: headers }
      post api_v1_auth_login_path, params: login_params, headers: headers
      expect(response.status).to eq(429)

      # Agora sim, a próxima requisição deve ser 403 (Blocklist)
      get api_v1_config_path, headers: headers
      expect(response.status).to eq(403)
      expect(JSON.parse(response.body)['message']).to include("bloqueado")
    end
  end
end
