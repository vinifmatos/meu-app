import { inject, Injectable, signal, computed, effect } from '@angular/core';
import { Deck, DeckCarta, FormatoDeck } from '@core/interfaces/decks.interface';
import { Carta } from '@core/interfaces/cartas.interface';
import { DecksService } from '@core/servicos/decks.service';
import { DecksValidadorService } from '@core/servicos/decks-validador.service';
import { AuthService } from '@core/servicos/auth.service';

export interface EditorState {
  deck: Deck | null;
  deckOriginal: string;
  isNovoDeck: boolean;
  salvando: boolean;
  exibirErros: boolean;
}

@Injectable()
export class EditorDeckStore {
  private readonly decksService = inject(DecksService);
  private readonly validadorService = inject(DecksValidadorService);
  private readonly authService = inject(AuthService);

  // State Signals
  readonly deck = signal<Deck | null>(null);
  readonly deckOriginal = signal<string>('');
  readonly isNovoDeck = signal(false);
  readonly salvando = signal(false);
  readonly exibirErros = signal(false);

  // Computed Signals
  readonly validacao = computed(() => this.validadorService.validar(this.deck()));

  readonly hasChanges = computed(() => {
    const d = this.deck();
    if (!d) return false;

    // Para novos decks, tem mudanças se houver qualquer carta
    if (this.isNovoDeck()) {
      return d.estatisticas.totalCartas > 0;
    }

    // Para decks existentes, compara a estrutura serializada
    const atual = JSON.stringify(this.serializarParaLocal(d));
    return atual !== this.deckOriginal();
  });

  readonly categorias = computed(() => {
    const d = this.deck();
    if (!d) return [];

    const totalGrupo = (grupo: DeckCarta[]) => grupo.reduce((acc, c) => acc + c.quantidade, 0);

    return [
      {
        titulo: 'Comandantes',
        cartas: d.cartas.comandantes,
        total: totalGrupo(d.cartas.comandantes),
      },
      { titulo: 'Criaturas', cartas: d.cartas.criaturas, total: totalGrupo(d.cartas.criaturas) },
      {
        titulo: 'Planinautas',
        cartas: d.cartas.planeswalkers,
        total: totalGrupo(d.cartas.planeswalkers),
      },
      {
        titulo: 'Mágicas Instantâneas',
        cartas: d.cartas.instantes,
        total: totalGrupo(d.cartas.instantes),
      },
      { titulo: 'Feitiços', cartas: d.cartas.feiticos, total: totalGrupo(d.cartas.feiticos) },
      { titulo: 'Artefatos', cartas: d.cartas.artefatos, total: totalGrupo(d.cartas.artefatos) },
      {
        titulo: 'Encantamentos',
        cartas: d.cartas.encantamentos,
        total: totalGrupo(d.cartas.encantamentos),
      },
      { titulo: 'Terrenos', cartas: d.cartas.terrenos, total: totalGrupo(d.cartas.terrenos) },
      { titulo: 'Outros', cartas: d.cartas.outros, total: totalGrupo(d.cartas.outros) },
    ];
  });

  constructor() {
    // Persistência automática no localStorage
    effect(() => {
      const d = this.deck();
      if (d && this.authService.estaAutenticado()) {
        const chave = this.gerarChaveCache(d.id, d.nome, d.formato);
        localStorage.setItem(chave, JSON.stringify(this.serializarParaLocal(d)));
      }
    });
  }

  // Actions
  initializeNovo(nome: string, formato: FormatoDeck) {
    const novoDeck: Deck = {
      id: 0,
      nome,
      formato,
      usuarioId: 0,
      cartas: {
        comandantes: [],
        criaturas: [],
        planeswalkers: [],
        instantes: [],
        feiticos: [],
        artefatos: [],
        encantamentos: [],
        terrenos: [],
        outros: [],
      },
      estatisticas: { totalCartas: 0, valido: false },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.deck.set(novoDeck);
    this.deckOriginal.set(JSON.stringify(this.serializarParaLocal(novoDeck)));
    this.isNovoDeck.set(true);
  }

  setDeck(d: Deck) {
    const serializado = JSON.stringify(this.serializarParaLocal(d));
    this.deck.set(d);
    this.deckOriginal.set(serializado);
    this.isNovoDeck.set(false);
  }

  adicionarCarta(carta: Carta, comoComandante = false) {
    this.deck.update((d) => {
      if (!d) return null;
      const novaEstrutura = { ...d.cartas };
      const categoria = this.obterCategoriaCarta(carta, comoComandante);
      const lista = [...(novaEstrutura as any)[categoria]];

      const index = lista.findIndex(
        (dc: any) => dc.carta.id === carta.id && dc.ehComandante === comoComandante,
      );

      if (index >= 0) {
        lista[index] = { ...lista[index], quantidade: lista[index].quantidade + 1 };
      } else {
        lista.push({ carta, quantidade: 1, ehComandante: comoComandante });
      }

      (novaEstrutura as any)[categoria] = lista;
      return {
        ...d,
        cartas: novaEstrutura,
        estatisticas: { ...d.estatisticas, totalCartas: d.estatisticas.totalCartas + 1 },
      };
    });
  }

  removerCarta(carta: Carta, comoComandante = false, tudo = false) {
    this.deck.update((d) => {
      if (!d) return null;
      const novaEstrutura = { ...d.cartas };
      const categoria = this.obterCategoriaCarta(carta, comoComandante);
      let lista = [...(novaEstrutura as any)[categoria]];

      const index = lista.findIndex(
        (dc: any) => dc.carta.id === carta.id && dc.ehComandante === comoComandante,
      );
      if (index === -1) return d;

      const qtdRemover = tudo ? lista[index].quantidade : 1;
      if (tudo || lista[index].quantidade === 1) {
        lista = lista.filter((_, i) => i !== index);
      } else {
        lista[index] = { ...lista[index], quantidade: lista[index].quantidade - 1 };
      }

      (novaEstrutura as any)[categoria] = lista;
      return {
        ...d,
        cartas: novaEstrutura,
        estatisticas: { ...d.estatisticas, totalCartas: d.estatisticas.totalCartas - qtdRemover },
      };
    });
  }

  podeAdicionar(carta: Carta, comoComandante = false): boolean {
    const d = this.deck();
    if (!d) return false;
    const limite = this.validadorService.obterLimiteCopias(d.formato, carta);
    const todasAsCartas: DeckCarta[] = Object.values(d.cartas).flat();
    const itemExistente = todasAsCartas.find(
      (dc) => dc.carta.oracleId === carta.oracleId && dc.ehComandante === comoComandante,
    );
    return (itemExistente?.quantidade ?? 0) < limite;
  }

  // Helpers privados (movidos do componente)
  private serializarParaLocal(d: Deck) {
    return {
      nome: d.nome,
      formato: d.formato,
      cartas: Object.entries(d.cartas).reduce((acc, [key, val]) => {
        acc[key] = (val as DeckCarta[]).map((dc) => ({
          cartaId: dc.carta.id,
          quantidade: dc.quantidade,
          ehComandante: dc.ehComandante,
          // Não incluímos o objeto carta completo na comparação para evitar ruído
        }));
        return acc;
      }, {} as any),
    };
  }

  private gerarChaveCache(id: number, nome?: string, formato?: string): string {
    if (id > 0) return `deck_edicao_id_${id}`;
    const nomeSanitizado = (nome || 'novo').toLowerCase().replace(/\s+/g, '_');
    return `deck_edicao_novo_${nomeSanitizado}_${formato || 'pauper'}`;
  }

  private obterCategoriaCarta(c: Carta, comoComandante: boolean): keyof Deck['cartas'] {
    if (comoComandante) return 'comandantes';
    const tl = (c.typeLine || '').toLowerCase();
    if (tl.includes('planeswalker')) return 'planeswalkers';
    if (tl.includes('creature')) return 'criaturas';
    if (tl.includes('instant')) return 'instantes';
    if (tl.includes('sorcery')) return 'feiticos';
    if (tl.includes('artifact')) return 'artefatos';
    if (tl.includes('enchantment')) return 'encantamentos';
    if (tl.includes('land')) return 'terrenos';
    return 'outros';
  }
}
