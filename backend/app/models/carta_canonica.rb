class CartaCanonica < ApplicationRecord
  include CartaExibicao

  self.table_name = "cartas_canonicas"
  self.primary_key = "id"
...

  # Como é uma view, marcamos como readonly para evitar tentativas acidentais de escrita
  def readonly?
    true
  end

  # Mantemos a associação com as faces (que estão na tabela original)
  has_many :faces, class_name: "FaceCarta", foreign_key: "carta_id", primary_key: "id"

  def self.refresh
    connection.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY cartas_canonicas")
  end
end
