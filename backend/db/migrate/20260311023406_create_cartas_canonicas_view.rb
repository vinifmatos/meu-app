class CreateCartasCanonicasView < ActiveRecord::Migration[8.0]
  def up
    # Criamos a Materialized View para versões únicas (Oracle IDs)
    # Priorizando PT, depois EN, e a data de lançamento mais recente.
    execute <<~SQL
      CREATE MATERIALIZED VIEW cartas_canonicas AS
      SELECT DISTINCT ON (oracle_id)
        id,
        scryfall_id,
        oracle_id,
        name,
        printed_name,
        type_line,
        printed_type_line,
        set,
        released_at,
        lang,
        colors,
        color_identity,
        mana_cost,
        oracle_text,
        printed_text,
        image_uris,
        search_vector
      FROM cartas
      ORDER BY oracle_id,
               (CASE WHEN lang = 'pt' THEN 1 WHEN lang = 'en' THEN 2 ELSE 3 END) ASC,
               released_at DESC;

      -- Índices essenciais para busca rápida na View
      CREATE UNIQUE INDEX index_cartas_canonicas_on_id ON cartas_canonicas (id);
      CREATE INDEX index_cartas_canonicas_on_oracle_id ON cartas_canonicas (oracle_id);
      CREATE INDEX index_cartas_canonicas_on_search_vector ON cartas_canonicas USING GIN (search_vector);
      CREATE INDEX index_cartas_canonicas_on_name ON cartas_canonicas (name);
    SQL
  end

  def down
    execute "DROP MATERIALIZED VIEW IF EXISTS cartas_canonicas;"
  end
end
