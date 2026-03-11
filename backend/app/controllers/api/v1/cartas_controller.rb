module Api
  module V1
    class CartasController < ApplicationController
      skip_before_action :autenticar_usuario!, only: %i[index show]

      def index
        @cartas = CartasQuery.new(filters: params[:filters]).call

        @cartas = @cartas.page(params[:page])
                         .per(params[:per_page] || 20)

        render_json_success(template: "api/v1/cartas/index", locals: { cartas: @cartas })
      end
      def show
        @carta = Carta.includes(:faces).find(params[:id])

        @versoes = Carta.where(oracle_id: @carta.oracle_id)
                        .where(lang: @carta.lang)
                        .order(released_at: :desc)

        render_json_success(template: "api/v1/cartas/show_template", locals: { carta: @carta, versoes: @versoes })
      end
    end
  end
end
