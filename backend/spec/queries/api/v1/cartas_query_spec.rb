require "rails_helper"

RSpec.describe Api::V1::CartasQuery do
  describe "#call" do
    let!(:oracle_id_1) { "oracle-1" }

    # Duas versões da mesma carta (Mesmo Oracle ID) - Garantimos que não são 'Creature'
    let!(:carta_en_antiga) { create(:carta, name: "Bolt", lang: "en", oracle_id: oracle_id_1, type_line: "Instant", released_at: 2.years.ago) }
    let!(:carta_en_nova) { create(:carta, name: "Bolt", lang: "en", oracle_id: oracle_id_1, type_line: "Instant", released_at: 1.year.ago) }
    let!(:carta_pt) { create(:carta, name: "Raio", lang: "pt", oracle_id: oracle_id_1, type_line: "Instant", released_at: 1.year.ago) }

    context "quando não há filtros" do
      it "retorna apenas uma versão de cada oracle_id" do
        results = described_class.new.call
        expect(results.count).to eq(1)
      end

      it "prioriza o idioma solicitado (pt)" do
        results = described_class.new(filters: { lang: "pt" }).call
        expect(results.first.id).to eq(carta_pt.id)
      end

      it "cai para 'en' se o idioma solicitado não existir" do
        results = described_class.new(filters: { lang: "es" }).call
        expect(results.first.id).to eq(carta_en_nova.id) # A mais recente em EN
      end
    end

    context "com filtros de busca" do
      it "filtra por nome" do
        create(:carta, name: "Counterspell", oracle_id: "oracle-2", type_line: "Instant")
        results = described_class.new(filters: { name: "Bolt" }).call
        expect(results.map(&:name)).to all(include("Bolt").or include("Raio"))
        expect(results.map(&:name)).not_to include("Counterspell")
      end

      it "filtra por type_line" do
        create(:carta, name: "Island", type_line: "Basic Land", oracle_id: "oracle-3")
        create(:carta, name: "Atog", type_line: "Creature", oracle_id: "oracle-4")

        results = described_class.new(filters: { type_line: "Creature" }).call
        expect(results.count).to eq(1)
        expect(results.first.name).to eq("Atog")
      end
    end
  end
end
