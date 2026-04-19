class CreateCartasCanonicas < ActiveRecord::Migration[8.0]
  def change
    create_view :cartas_canonicas, materialized: true

    add_index :cartas_canonicas, :id, unique: true
    add_index :cartas_canonicas, :oracle_id
    add_index :cartas_canonicas, :name
    add_index :cartas_canonicas, :search_vector, using: :gin
  end
end
