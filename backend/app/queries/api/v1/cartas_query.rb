module Api
  module V1
    class CartasQuery
      attr_reader :relation, :filters

      def initialize(relation = Carta.all, filters: nil)
        @relation = relation
        @filters = filters || {}
      end

      def call
        # 1. Aplicamos os filtros básicos primeiro
        scope = apply_basic_filters(relation)

        # 2. Busca por nome (pré-seleção de Oracle IDs)
        if filters[:name].present?
          scope = filter_by_name(scope)
        end

        # 3. Lógica de versão canônica (DISTINCT ON oracle_id)
        idioma = (filters[:lang] || "en").to_s
        priority_sql = <<~SQL.squish
          CASE
            WHEN lang = #{Carta.connection.quote(idioma)} THEN 1
            WHEN lang = 'en' THEN 2
            ELSE 3
          END
        SQL

        # Pegamos os IDs das versões canônicas que respeitam os filtros
        canonical_ids = scope.select("DISTINCT ON (cartas.oracle_id) cartas.id, #{priority_sql} AS lang_priority")
                             .order("cartas.oracle_id, lang_priority ASC, cartas.released_at DESC")
                             .map(&:id)

        # 4. Retornamos a relação final baseada nos IDs selecionados
        Carta.includes(:faces)
             .where(id: canonical_ids)
             .order(Arel.sql("COALESCE(cartas.printed_name, cartas.name) ASC"))
      end

      private

      def apply_basic_filters(scope)
        scope = scope.where("cartas.type_line ILIKE ?", "%#{filters[:type_line]}%") if filters[:type_line].present?
        scope = scope.where(set: filters[:set]) if filters[:set].present?
        scope = scope.where(oracle_id: filters[:oracle_id]) if filters[:oracle_id].present?

        if filters[:colors].present?
          cores = Array(filters[:colors]).to_json
          scope = scope.where("cartas.colors @> ?::jsonb", cores)
        end

        if filters[:color_identity].present?
          identidade = Array(filters[:color_identity])
          scope = scope.where("ARRAY(SELECT jsonb_array_elements_text(cartas.color_identity))::text[] <@ ARRAY[?]::text[]", identidade)
        end

        scope
      end

      def filter_by_name(scope)
        termo = filters[:name].strip
        query_parcial = termo.split(/\s+/).map { |w| "#{w}:*" }.join(" & ")

        oracle_ids = Carta.where("search_vector @@ to_tsquery('simple', ?)", query_parcial)
                          .distinct
                          .pluck(:oracle_id)

        scope.where(oracle_id: oracle_ids)
      end
    end
  end
end
