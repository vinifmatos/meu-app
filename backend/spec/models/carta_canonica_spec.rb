require 'rails_helper'

RSpec.describe CartaCanonica, type: :model do
  describe "métodos de exibição" do
    let(:carta) { build(:carta, name: "Counterspell", printed_name: "Anular", type_line: "Instant", printed_type_line: "Mágica Instantânea", oracle_text: "Counter target spell.", printed_text: "Anule a mágica alvo.") }
    
    # Criamos uma instância de CartaCanonica fake para testar o concern
    # Já que não podemos usar build(:carta_canonica) sem factory
    subject { described_class.new(carta.attributes) }

    it "retorna nome_exibicao corretamente" do
      expect(subject.nome_exibicao).to eq("Anular")
      subject.printed_name = nil
      expect(subject.nome_exibicao).to eq("Counterspell")
    end

    it "retorna tipo_exibicao corretamente" do
      expect(subject.tipo_exibicao).to eq("Mágica Instantânea")
      subject.printed_type_line = nil
      expect(subject.tipo_exibicao).to eq("Instant")
    end

    it "retorna texto_exibicao corretamente" do
      expect(subject.texto_exibicao).to eq("Anule a mágica alvo.")
      subject.printed_text = nil
      expect(subject.texto_exibicao).to eq("Counter target spell.")
    end
  end

  describe ".refresh" do
    it "executa o refresh da materialized view" do
      expect(ActiveRecord::Base.connection).to receive(:execute).with(/REFRESH MATERIALIZED VIEW CONCURRENTLY cartas_canonicas/)
      described_class.refresh
    end
  end
end
