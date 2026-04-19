import { CommonModule, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
  signal,
  HostListener,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Carta } from '@core/interfaces/cartas.interface';
import { Deck, FormatoDeck } from '@core/interfaces/decks.interface';
import { SimbolosPipe } from '@core/pipes/simbolos.pipe';
import { DecksService } from '@core/servicos/decks.service';
import { CartasService, FiltrosCarta } from '@features/cartas/servicos/cartas.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectButtonModule } from 'primeng/selectbutton';
import { TagModule } from 'primeng/tag';
import { ToggleButtonModule } from 'primeng/togglebutton';
import { TooltipModule } from 'primeng/tooltip';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { PreviewCartaComponent } from './preview-carta.component';
import { EditorDeckStore } from '../../servicos/editor-deck.store';

@Component({
  selector: 'app-editor-deck',
  standalone: true,
  providers: [EditorDeckStore],
  imports: [
    CommonModule,
    NgOptimizedImage,
    RouterLink,
    ButtonModule,
    InputTextModule,
    CardModule,
    TagModule,
    SimbolosPipe,
    IconFieldModule,
    InputIconModule,
    MessageModule,
    FormsModule,
    ReactiveFormsModule,
    PreviewCartaComponent,
    SelectButtonModule,
    ToggleButtonModule,
    TooltipModule,
    ConfirmDialogModule,
  ],
  template: `
    <p-confirmdialog></p-confirmdialog>
    <div class="container mx-auto p-4 max-w-7xl">
      @if (store.deck(); as d) {
        <!-- Cabeçalho do Editor -->
        <div
          class="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 bg-surface p-6 rounded-xl border border-surface shadow-sm"
        >
          <div class="flex flex-col gap-1">
            <div class="flex items-center gap-3">
              <p-button icon="pi pi-arrow-left" [text]="true" routerLink="/meus-decks"></p-button>
              <h1 class="text-3xl font-bold">{{ d.nome }}</h1>
              <p-tag
                [value]="d.formato.toUpperCase()"
                [severity]="d.formato === 'pauper' ? 'info' : 'warn'"
              ></p-tag>
            </div>
            <p class="text-surface-500 pl-12">{{ d.estatisticas.totalCartas }} cartas no total</p>
          </div>

          <div class="flex gap-2 pl-12 md:pl-0">
            @if (store.hasChanges()) {
              <p-button
                label="Salvar Alterações"
                icon="pi pi-save"
                (click)="salvar()"
                [loading]="store.salvando()"
              ></p-button>
            }
            @if (store.validacao().valido) {
              <p-message severity="success" text="Deck Válido"></p-message>
            } @else {
              <p-button
                label="Erros ({{ store.validacao().erros.length }})"
                severity="danger"
                icon="pi pi-exclamation-triangle"
                (click)="store.exibirErros.set(!store.exibirErros())"
              ></p-button>
            }
          </div>
        </div>

        @if (store.exibirErros() && !store.validacao().valido) {
          <div class="mb-6">
            <p-message severity="error">
              <div class="flex flex-col gap-2">
                <h3 class="font-bold">O Deck não atende as regras do formato:</h3>
                <ul class="list-disc pl-5">
                  @for (erro of store.validacao().erros; track $index) {
                    <li>{{ erro }}</li>
                  }
                </ul>
              </div>
            </p-message>
          </div>
        }

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Coluna da Esquerda: Busca -->
          <div class="lg:col-span-4 flex flex-col gap-4">
            <p-card header="Adicionar Cartas">
              <div class="flex flex-col gap-4">
                <!-- Filtros de Busca -->
                <div
                  class="flex flex-col gap-2 p-3 bg-surface-emphasis rounded-lg border border-surface shadow-inner"
                >
                  <p-iconField iconPosition="left">
                    <p-inputIcon
                      [styleClass]="carregandoBusca() ? 'pi pi-spin pi-spinner' : 'pi pi-search'"
                    ></p-inputIcon>
                    <input
                      type="text"
                      pInputText
                      placeholder="Nome da carta..."
                      [formControl]="buscaControl"
                      class="w-full p-inputtext-sm"
                    />
                  </p-iconField>

                  <div class="flex flex-col gap-2 mt-2">
                    <input
                      type="text"
                      pInputText
                      placeholder="Tipo (ex: Creature, Land...)"
                      [(ngModel)]="filtroTipo"
                      (ngModelChange)="onFiltroChange()"
                      class="w-full p-inputtext-sm"
                    />

                    <div class="flex flex-col gap-1">
                      <span class="text-[10px] font-bold uppercase text-surface/60 ml-1"
                        >Cores</span
                      >
                      <p-selectButton
                        [options]="opcoesCores"
                        [(ngModel)]="filtroCores"
                        [multiple]="true"
                        (ngModelChange)="onFiltroChange()"
                        styleClass="p-selectbutton-sm justify-between flex"
                        data-test-id="filtro-cores"
                      >
                        <ng-template #item let-item>
                          <div [innerHTML]="'{' + item.value + '}' | simbolos"></div>
                        </ng-template>
                      </p-selectButton>
                    </div>

                    @if (d.formato === 'commander') {
                      <p-toggleButton
                        [(ngModel)]="filtroIdentidade"
                        onLabel="Filtrar por Identidade"
                        offLabel="Ignorar Identidade"
                        onIcon="pi pi-filter-fill"
                        offIcon="pi pi-filter"
                        (ngModelChange)="onFiltroChange()"
                        styleClass="w-full p-button-sm mt-1"
                        data-test-id="toggle-identidade"
                      ></p-toggleButton>
                    }
                  </div>
                </div>

                <div class="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-2">
                  @for (c of resultadosBusca(); track c.id) {
                    <div
                      class="flex items-center justify-between p-2 hover:bg-highlight group rounded-lg border border-transparent hover:border-surface transition-all"
                    >
                      <div
                        class="flex items-center gap-3 cursor-help"
                        (mouseenter)="mostrarPreview(c, $event)"
                        (mouseleave)="esconderPreview()"
                      >
                        <div class="w-10 h-14 relative rounded overflow-hidden shadow-sm shrink-0">
                          <img
                            [ngSrc]="obterImagemSmall(c)"
                            [alt]="c.name"
                            fill
                            class="object-cover"
                          />
                        </div>
                        <div class="flex flex-col">
                          <span
                            class="text-sm font-bold truncate w-32 md:w-40 text-surface group-hover:text-color-emphasis"
                            >{{ c.name }}</span
                          >
                          <span
                            class="text-xs text-surface uppercase group-hover:text-color-emphasis/80"
                            >{{ c.set }}</span
                          >
                        </div>
                      </div>
                      <div class="flex gap-1">
                        @if (d.formato === 'commander') {
                          <p-button
                            icon="pi pi-star"
                            size="small"
                            [text]="true"
                            pTooltip="Comandante"
                            (click)="store.adicionarCarta(c, true)"
                            styleClass="group-hover:text-color-emphasis"
                            data-test-id="btn-adicionar-comandante"
                          ></p-button>
                        }
                        <p-button
                          icon="pi pi-plus"
                          size="small"
                          [text]="true"
                          (click)="store.adicionarCarta(c)"
                          [disabled]="!store.podeAdicionar(c)"
                          styleClass="group-hover:text-color-emphasis"
                          data-test-id="btn-adicionar-carta"
                        ></p-button>
                      </div>
                    </div>
                  } @empty {
                    @if (buscaControl.value && !carregandoBusca()) {
                      <p class="text-center text-surface py-4 italic">Nenhuma carta encontrada.</p>
                    }
                  }
                </div>
              </div>
            </p-card>
          </div>

          <!-- Coluna da Direita: Lista do Deck -->
          <div class="lg:col-span-8 flex flex-col gap-6">
            @for (cat of store.categorias(); track cat.titulo) {
              @if (cat.cartas.length > 0) {
                <div class="bg-surface rounded-xl border border-surface overflow-hidden shadow-sm">
                  <div
                    class="bg-emphasis px-4 py-2 border-b border-surface flex justify-between items-center"
                  >
                    <h3 class="font-bold text-lg text-color">
                      {{ cat.titulo }}
                    </h3>
                    <p-tag [value]="cat.total.toString()" severity="secondary"></p-tag>
                  </div>
                  <div class="divide-y divide-surface">
                    @for (
                      item of cat.cartas;
                      track item.carta.id + (item.ehComandante ? '-cmd' : '')
                    ) {
                      <div
                        class="flex items-center justify-between p-3 hover:bg-highlight group transition-colors border-surface"
                      >
                        <div class="flex items-center gap-4">
                          <span
                            class="font-mono font-bold text-primary w-6 text-center group-hover:text-color-emphasis"
                            >{{ item.quantidade }}</span
                          >
                          <div class="flex flex-col">
                            <span
                              class="font-bold hover:text-primary cursor-pointer text-surface group-hover:text-color-emphasis"
                              [routerLink]="['/cartas', item.carta.id]"
                              (mouseenter)="mostrarPreview(item.carta, $event)"
                              (mouseleave)="esconderPreview()"
                              >{{ item.carta.name }}</span
                            >
                            <div class="flex items-center gap-2">
                              <span
                                class="text-xs text-surface uppercase group-hover:text-color-emphasis/80"
                                >{{ item.carta.set }}</span
                              >
                              @if (item.ehComandante) {
                                <p-tag
                                  value="COMANDANTE"
                                  severity="warn"
                                  styleClass="text-[8px] px-1 py-0"
                                ></p-tag>
                              }
                            </div>
                          </div>
                        </div>
                        <div class="flex items-center gap-4">
                          <div
                            class="hidden md:block text-sm group-hover:text-color-emphasis"
                            [innerHTML]="item.carta.manaCost | simbolos"
                          ></div>
                          <div
                            class="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <p-button
                              icon="pi pi-plus"
                              size="small"
                              [text]="true"
                              (click)="store.adicionarCarta(item.carta, item.ehComandante)"
                              [disabled]="!store.podeAdicionar(item.carta, item.ehComandante)"
                              styleClass="group-hover:text-color-emphasis"
                            ></p-button>
                            <p-button
                              icon="pi pi-minus"
                              size="small"
                              [text]="true"
                              severity="secondary"
                              (click)="store.removerCarta(item.carta, item.ehComandante)"
                              styleClass="group-hover:text-color-emphasis"
                            ></p-button>
                            <p-button
                              icon="pi pi-trash"
                              size="small"
                              [text]="true"
                              severity="danger"
                              (click)="store.removerCarta(item.carta, item.ehComandante, true)"
                              styleClass="group-hover:text-color-emphasis"
                            ></p-button>
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            }
          </div>
        </div>
      } @else {
        <div class="flex justify-center items-center h-64">
          <i class="pi pi-spin pi-spinner text-4xl"></i>
        </div>
      }

      <!-- Preview no Hover -->
      <app-preview-carta
        class="deck-editor-preview"
        [carta]="cartaPreview()"
        [x]="mouseX()"
        [y]="mouseY()"
      ></app-preview-carta>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorDeckComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly decksService = inject(DecksService);
  private readonly cartasService = inject(CartasService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);
  readonly store = inject(EditorDeckStore);
  private readonly destroy$ = new Subject<void>();

  // UI Local State
  buscaControl = new FormControl('');
  resultadosBusca = signal<Carta[]>([]);
  carregandoBusca = signal(false);
  filtroTipo = '';
  filtroCores: string[] = [];
  filtroIdentidade = true;
  opcoesCores = [
    { label: 'W', value: 'W' },
    { label: 'U', value: 'U' },
    { label: 'B', value: 'B' },
    { label: 'R', value: 'R' },
    { label: 'G', value: 'G' },
  ];

  // Preview
  cartaPreview = signal<Carta | null>(null);
  mouseX = signal(0);
  mouseY = signal(0);

  ngOnInit() {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params['id'];
      if (id === 'novo') {
        this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((queryParams) => {
          const nome = queryParams['nome'] ?? 'Novo Deck';
          const formato = (queryParams['formato'] as FormatoDeck) ?? 'pauper';
          this.restaurarOuInicializar(0, nome, formato);
        });
      } else if (id) {
        this.restaurarOuInicializar(+id);
      }
    });

    this.configurarBuscaAutomatica();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private configurarBuscaAutomatica() {
    this.buscaControl.valueChanges
      .pipe(debounceTime(500), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((termo) => {
        this.buscarCartas(termo || '');
      });
  }

  private restaurarOuInicializar(id: number, nomePadrao?: string, formatoPadrao?: FormatoDeck) {
    const chave = this.gerarChaveCache(id, nomePadrao, formatoPadrao);
    const salvo = localStorage.getItem(chave);

    if (salvo) {
      this.confirmationService.confirm({
        message: 'Existe uma edição não salva para este deck. Deseja restaurar o progresso?',
        header: 'Restaurar Alterações',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Sim, Restaurar',
        rejectLabel: 'Não, Começar de Novo',
        accept: () => {
          try {
            const dados = JSON.parse(salvo);
            const d: Deck = {
              id: id,
              nome: dados.nome,
              formato: dados.formato,
              usuarioId: 0,
              cartas: dados.cartas,
              estatisticas: { totalCartas: this.calcularTotal(dados.cartas), valido: false },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            this.store.setDeck(d);
            this.messageService.add({
              severity: 'info',
              summary: 'Restaurado',
              detail: 'O progresso anterior foi carregado.',
            });
          } catch (e) {
            console.error('Erro ao restaurar deck', e);
            this.inicializarPadrao(id, nomePadrao, formatoPadrao);
          }
        },
        reject: () => {
          localStorage.removeItem(chave);
          this.inicializarPadrao(id, nomePadrao, formatoPadrao);
        },
      });
    } else {
      this.inicializarPadrao(id, nomePadrao, formatoPadrao);
    }
  }

  private async inicializarPadrao(id: number, nomePadrao?: string, formatoPadrao?: FormatoDeck) {
    if (id === 0) {
      this.store.initializeNovo(nomePadrao!, formatoPadrao!);
    } else {
      const d = await this.decksService.obterDeck(id);
      if (d) this.store.setDeck(d);
    }
  }

  private calcularTotal(cartas: any): number {
    return Object.values(cartas)
      .flat()
      .reduce((acc: number, c: any) => acc + (c.quantidade || 0), 0);
  }

  private gerarChaveCache(id: number, nome?: string, formato?: string): string {
    if (id > 0) return `deck_edicao_id_${id}`;
    const nomeSanitizado = (nome || 'novo').toLowerCase().replace(/\s+/g, '_');
    return `deck_edicao_novo_${nomeSanitizado}_${formato || 'pauper'}`;
  }

  onFiltroChange() {
    this.buscarCartas(this.buscaControl.value || '');
  }

  buscarCartas(termo: string) {
    const d = this.store.deck();
    const termoTipo = this.filtroTipo.trim();
    const temFiltroAtivo =
      termo.trim().length > 0 || termoTipo.length > 0 || this.filtroCores.length > 0;

    if (!temFiltroAtivo) {
      this.resultadosBusca.set([]);
      return;
    }

    this.carregandoBusca.set(true);
    const filtros: FiltrosCarta = {
      nome: termo,
      typeLine: termoTipo,
      colors: this.filtroCores.length > 0 ? this.filtroCores : undefined,
    };

    if (d?.formato === 'commander' && this.filtroIdentidade) {
      const identidade = new Set<string>();
      d.cartas.comandantes.forEach((c) =>
        c.carta.colorIdentity?.forEach((cor) => identidade.add(cor)),
      );
      if (identidade.size) filtros.colorIdentity = Array.from(identidade);
    }

    this.cartasService.obterCartas(1, 15, filtros).subscribe((res) => {
      this.resultadosBusca.set(res.data?.cartas ?? []);
      this.carregandoBusca.set(false);
    });
  }

  async salvar() {
    const d = this.store.deck();
    if (!d) return;

    this.store.salvando.set(true);
    try {
      const listaSimples = Object.values(d.cartas)
        .flat()
        .map((dc: any) => ({
          carta_id: dc.carta.id,
          quantidade: dc.quantidade,
          eh_comandante: dc.ehComandante,
        }));

      let resultado;
      if (this.store.isNovoDeck()) {
        resultado = await this.decksService.criarDeckComCartas(d.nome, d.formato, listaSimples);
      } else {
        resultado = await this.decksService.atualizarCartasDeck(d.id, listaSimples);
      }

      if (resultado) {
        localStorage.removeItem(this.gerarChaveCache(d.id, d.nome, d.formato));
        if (this.store.isNovoDeck()) {
          this.router.navigate(['/decks', resultado.id], { replaceUrl: true });
        } else {
          this.store.setDeck(resultado);
        }
      }
    } catch (e) {
      console.error('Erro ao salvar deck', e);
    } finally {
      this.store.salvando.set(false);
    }
  }

  mostrarPreview(c: Carta, event: MouseEvent) {
    this.cartaPreview.set(c);
    this.mouseX.set(event.clientX);
    this.mouseY.set(event.clientY);
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (this.cartaPreview()) {
      this.mouseX.set(event.clientX);
      this.mouseY.set(event.clientY);
    }
  }

  esconderPreview() {
    this.cartaPreview.set(null);
  }

  obterImagemSmall(c: Carta): string {
    return c.imageUris?.small ?? c.faces[0]?.imageUris?.small ?? '/card.png';
  }
}
