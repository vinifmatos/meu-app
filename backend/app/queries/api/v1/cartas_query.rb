module Api
  module V1
    class CartasQuery
      attr_reader :relation, :filters

      def initialize(relation = CartaCanonica.all, filters: nil)
        @relation = relation
        @filters = filters || {}
      end

      def call
        # 1. Aplicamos os filtros básicos (Agora na View, muito mais rápido)
        scope = apply_basic_filters(relation)

        # 2. Busca por nome diretamente via GIN Index na View
        if filters[:name].present?
          scope = filter_by_name(scope)
        end

        # 3. Ordenação final e carregamento de associações
        # Não precisamos mais de DISTINCT ON nem subqueries complexas!
        scope.includes(:faces)
             .order(Arel.sql("COALESCE(cartas_canonicas.printed_name, cartas_canonicas.name) ASC"))
      end

      private

      def apply_basic_filters(scope)
        scope = scope.where("cartas_canonicas.type_line ILIKE ?", "%#{filters[:type_line]}%") if filters[:type_line].present?
        scope = scope.where(set: filters[:set]) if filters[:set].present?
        scope = scope.where(oracle_id: filters[:oracle_id]) if filters[:oracle_id].present?

        if filters[:colors].present?
          cores = Array(filters[:colors]).to_json
          scope = scope.where("cartas_canonicas.colors @> ?::jsonb", cores)
        end

        if filters[:color_identity].present?
          identidade = Array(filters[:color_identity])
          scope = scope.where("ARRAY(SELECT jsonb_array_elements_text(cartas_canonicas.color_identity))::text[] <@ ARRAY[?]::text[]", identidade)
        end

        scope
      end

      def filter_by_name(scope)
        termo = filters[:name].strip
        query_parcial = termo.split(/\s+/).map { |w| "#{w}:*" }.join(" & ")

        # Match direto no search_vector da View
        scope.where("cartas_canonicas.search_vector @@ to_tsquery('simple', ?)", query_parcial)
      end
    end
  end
end
