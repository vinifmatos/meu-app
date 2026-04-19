# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.0].define(version: 2026_03_11_193502) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "pg_stat_statements"

  create_table "banimento_ips", force: :cascade do |t|
    t.string "ip", null: false
    t.string "motivo"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index [ "ip" ], name: "index_banimento_ips_on_ip", unique: true
  end

  create_table "cartas", force: :cascade do |t|
    t.string "scryfall_id", null: false
    t.string "oracle_id"
    t.string "power"
    t.string "toughness"
    t.string "mana_cost"
    t.string "set"
    t.string "collector_number"
    t.string "lang", null: false
    t.jsonb "colors"
    t.jsonb "color_identity"
    t.jsonb "color_indicator"
    t.string "name"
    t.string "type_line"
    t.text "oracle_text"
    t.jsonb "image_uris"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.date "released_at"
    t.string "rarity"
    t.string "printed_name"
    t.string "printed_type_line"
    t.text "printed_text"
    t.virtual "search_vector", type: :tsvector, as: "(((((setweight(to_tsvector('simple'::regconfig, (COALESCE(name, ''::character varying))::text), 'A'::\"char\") || setweight(to_tsvector('simple'::regconfig, (COALESCE(printed_name, ''::character varying))::text), 'A'::\"char\")) || setweight(to_tsvector('simple'::regconfig, (COALESCE(type_line, ''::character varying))::text), 'B'::\"char\")) || setweight(to_tsvector('simple'::regconfig, (COALESCE(printed_type_line, ''::character varying))::text), 'B'::\"char\")) || setweight(to_tsvector('simple'::regconfig, COALESCE(oracle_text, ''::text)), 'C'::\"char\")) || setweight(to_tsvector('simple'::regconfig, COALESCE(printed_text, ''::text)), 'C'::\"char\"))", stored: true
    t.jsonb "legalities"
    t.index [ "lang" ], name: "index_cartas_on_lang"
    t.index [ "oracle_id" ], name: "index_cartas_on_oracle_id"
    t.index [ "scryfall_id" ], name: "index_cartas_on_scryfall_id", unique: true
    t.index [ "search_vector" ], name: "index_cartas_on_search_vector", using: :gin
  end

  create_table "deck_cartas", force: :cascade do |t|
    t.bigint "deck_id", null: false
    t.bigint "carta_id", null: false
    t.integer "quantidade"
    t.boolean "eh_comandante"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index [ "carta_id" ], name: "index_deck_cartas_on_carta_id"
    t.index [ "deck_id" ], name: "index_deck_cartas_on_deck_id"
  end

  create_table "decks", force: :cascade do |t|
    t.bigint "usuario_id", null: false
    t.string "nome"
    t.integer "formato"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index [ "usuario_id" ], name: "index_decks_on_usuario_id"
  end

  create_table "faces_cartas", force: :cascade do |t|
    t.bigint "carta_id", null: false
    t.integer "face", null: false
    t.string "power"
    t.string "toughness"
    t.string "type_line"
    t.string "mana_cost"
    t.jsonb "colors"
    t.string "name"
    t.text "oracle_text"
    t.jsonb "image_uris"
    t.string "illustration_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "printed_name"
    t.string "printed_type_line"
    t.text "printed_text"
    t.index [ "carta_id", "face", "illustration_id" ], name: "index_faces_cartas_on_carta_id_and_face_and_illustration_id", unique: true
    t.index [ "carta_id" ], name: "index_faces_cartas_on_carta_id"
    t.index [ "face" ], name: "index_faces_cartas_on_face"
  end

  create_table "importacoes_scryfall", force: :cascade do |t|
    t.integer "tipo"
    t.integer "status"
    t.float "progresso", default: 0.0, null: false
    t.integer "readed_size", default: 0, null: false
    t.text "mensagem_erro"
    t.datetime "started_at"
    t.datetime "finished_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "file_path"
    t.bigint "file_size"
  end

  create_table "refresh_tokens", force: :cascade do |t|
    t.bigint "usuario_id", null: false
    t.string "token", null: false
    t.datetime "expires_at", null: false
    t.datetime "revoked_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index [ "token" ], name: "index_refresh_tokens_on_token", unique: true
    t.index [ "usuario_id" ], name: "index_refresh_tokens_on_usuario_id"
  end

  create_table "simbolos", force: :cascade do |t|
    t.string "symbol", null: false
    t.string "english", null: false
    t.boolean "represents_mana", null: false
    t.integer "mana_value"
    t.boolean "appears_in_mana_costs", null: false
    t.jsonb "colors", null: false
    t.boolean "hybrid", null: false
    t.boolean "phyrexian", null: false
    t.string "svg_uri"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index [ "symbol" ], name: "index_simbolos_on_symbol", unique: true
  end

  create_table "usuarios", force: :cascade do |t|
    t.string "username", null: false
    t.string "nome"
    t.string "password_digest"
    t.integer "role", default: 1, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "email"
    t.datetime "confirmed_at"
    t.string "confirmation_token"
    t.string "unconfirmed_email"
    t.index [ "confirmation_token" ], name: "index_usuarios_on_confirmation_token", unique: true
    t.index [ "email" ], name: "index_usuarios_on_email", unique: true
    t.index [ "role" ], name: "index_usuarios_on_role"
    t.index [ "username" ], name: "index_usuarios_on_username", unique: true
  end

  add_foreign_key "deck_cartas", "cartas"
  add_foreign_key "deck_cartas", "decks"
  add_foreign_key "decks", "usuarios"
  add_foreign_key "faces_cartas", "cartas"
  add_foreign_key "refresh_tokens", "usuarios"

  create_view "cartas_canonicas", materialized: true, sql_definition: <<-SQL
      SELECT DISTINCT ON (oracle_id) id,
      scryfall_id,
      oracle_id,
      name,
      printed_name,
      type_line,
      printed_type_line,
      set,
      collector_number,
      released_at,
      lang,
      colors,
      color_identity,
      color_indicator,
      mana_cost,
      power,
      toughness,
      oracle_text,
      printed_text,
      image_uris,
      rarity,
      legalities,
      search_vector,
      created_at,
      updated_at
     FROM cartas
    ORDER BY oracle_id,
          CASE
              WHEN ((lang)::text = 'pt'::text) THEN 1
              WHEN ((lang)::text = 'en'::text) THEN 2
              ELSE 3
          END, released_at DESC;
  SQL
  add_index "cartas_canonicas", [ "id" ], name: "index_cartas_canonicas_on_id", unique: true
  add_index "cartas_canonicas", [ "name" ], name: "index_cartas_canonicas_on_name"
  add_index "cartas_canonicas", [ "oracle_id" ], name: "index_cartas_canonicas_on_oracle_id"
  add_index "cartas_canonicas", [ "search_vector" ], name: "index_cartas_canonicas_on_search_vector", using: :gin
end
