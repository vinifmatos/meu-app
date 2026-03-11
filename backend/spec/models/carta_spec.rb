require 'rails_helper'
RSpec.describe Carta, type: :model do
  describe "métodos de exibição" do
    let(:carta) { build(:carta, name: "Counterspell", printed_name: "Anular", type_line: "Instant", printed_type_line: "Mágica Instantânea", oracle_text: "Counter target spell.", printed_text: "Anule a mágica alvo.") }

    it "retorna nome_exibicao corretamente" do
      expect(carta.nome_exibicao).to eq("Anular")
      carta.printed_name = nil
      expect(carta.nome_exibicao).to eq("Counterspell")
    end

    it "retorna tipo_exibicao corretamente" do
      expect(carta.tipo_exibicao).to eq("Mágica Instantânea")
      carta.printed_type_line = nil
      expect(carta.tipo_exibicao).to eq("Instant")
    end

    it "retorna texto_exibicao corretamente" do
      expect(carta.texto_exibicao).to eq("Anule a mágica alvo.")
      carta.printed_text = nil
      expect(carta.texto_exibicao).to eq("Counter target spell.")
    end
  end

  describe '.import_from_scryfall' do
...

    let(:data) do
      [
        {
          "id" => "scryfall-id-1",
          "oracle_id" => "oracle-id-1",
          "name" => "Counterspell",
          "lang" => "en",
          "released_at" => "1993-08-05",
          "rarity" => "common",
          "type_line" => "Instant",
          "legalities" => {
            "standard" => "not_legal",
            "modern" => "legal",
            "pauper" => "legal",
            "commander" => "legal",
            "vintage" => "restricted"
          }
        }
      ]
    end

    it 'salva as legalidades da carta' do
      Carta.import_from_scryfall(data)
      carta = Carta.find_by(scryfall_id: "scryfall-id-1")

      expect(carta.legalities).to be_present
      expect(carta.legalities['pauper']).to eq('legal')
      expect(carta.legalities['vintage']).to eq('restricted')
    end
  end
end
