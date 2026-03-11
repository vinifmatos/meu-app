require "rails_helper"

RSpec.describe "Api::V1::Cartas", type: :request do
  let(:headers) { { "Accept" => "application/json" } }

  before do
    # Limpa cartas e faces para evitar poluição de outros testes
    FaceCarta.delete_all
    DeckCarta.delete_all
    Carta.delete_all
  end

  describe "GET /api/v1/cartas" do
    let!(:cartas) { create_list(:carta, 25) }

    before do
      CartaCanonica.refresh
    end

    it "retorna uma lista de cartas com paginação" do
      get api_v1_cartas_path, params: { page: 1, per_page: 10 }, headers: headers

      expect(response).to have_http_status(:success)

      json_response = JSON.parse(response.body)
      expect(json_response["data"]["cartas"].size).to eq(10)
    end

    it "filtra as cartas pelo nome" do
      carta_especifica = create(:carta, name: "Cartinha Especial")
      CartaCanonica.refresh

      get api_v1_cartas_path, params: { filters: { name: "Especial" } }, headers: headers

      expect(response).to have_http_status(:success)
      json_response = JSON.parse(response.body)
      expect(json_response["data"]["cartas"].any? { |c| c["name"] == carta_especifica.name }).to be_truthy
    end

    it "filtra as cartas pelo type_line" do
      create(:carta, name: "Atog", type_line: "Creature — Atog", oracle_id: "atog-id")
      CartaCanonica.refresh

      get "/api/v1/cartas?filters[typeLine]=Creature", headers: headers

      json_response = JSON.parse(response.body)
      cartas_retornadas = json_response["data"]["cartas"]

      expect(cartas_retornadas.any?).to be_truthy
      expect(cartas_retornadas.all? { |c| c["typeLine"]&.include?("Creature") }).to be_truthy
    end

    it "filtra as cartas pelas cores (inclusão)" do
      create(:carta, name: "Izzet Spell", colors: [ "U", "R" ])
      CartaCanonica.refresh

      get api_v1_cartas_path, params: { filters: { colors: [ "U", "R" ] } }, headers: headers

      json_response = JSON.parse(response.body)
      nomes = json_response["data"]["cartas"].map { |c| c["name"] }
      expect(nomes).to include("Izzet Spell")
    end

    it "filtra as cartas pela identidade de cor (contido em)" do
      create(:carta, name: "Bolt", color_identity: [ "R" ])
      CartaCanonica.refresh

      get api_v1_cartas_path, params: { filters: { color_identity: [ "U", "R" ] } }, headers: headers

      json_response = JSON.parse(response.body)
      nomes = json_response["data"]["cartas"].map { |c| c["name"] }
      expect(nomes).to include("Bolt")
    end

    it "ordena as cartas" do
      # Limpamos as cartas criadas no let! para garantir a ordem exata deste teste
      Carta.delete_all
      create(:carta, name: "Abacaxi")
      create(:carta, name: "Zebra")
      CartaCanonica.refresh

      get api_v1_cartas_path, params: { sort: "name" }, headers: headers

      expect(response).to have_http_status(:success)
      json_response = JSON.parse(response.body)
      expect(json_response["data"]["cartas"].first["name"]).to eq("Abacaxi")
    end
  end

  describe "GET /api/v1/cartas/:id" do
    let!(:carta) { create(:carta) }
    let!(:carta_com_faces) { create(:carta, :with_faces) }

    before { CartaCanonica.refresh }

    it "retorna os detalhes de uma carta" do
      get api_v1_carta_path(carta), headers: headers

      expect(response).to have_http_status(:success)

      json_response = JSON.parse(response.body)
      expect(json_response["data"]["carta"]["id"]).to eq(carta.id)
    end

    it "retorna as faces da carta se existirem" do
      get api_v1_carta_path(carta_com_faces), headers: headers

      expect(response).to have_http_status(:success)

      json_response = JSON.parse(response.body)
      expect(json_response["data"]["carta"]["faces"].size).to eq(2)
    end
  end
end
