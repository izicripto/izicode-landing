# Sistema de design — Izicode Edu

Direção: **clara, calorosa e concreta** — papel de material didático e bancada de oficina, não painel de software. Fundo de papel, tinta escura, o azul da marca para agir, um açafrão para destacar. A hierarquia vem do tamanho e do peso do texto, não de caixas e sombras. Só existe tema claro.

Para ver tudo renderizado: `public/css/tokens-demo.html` (em produção, `/css/tokens-demo.html`).

## Onde mora cada coisa

| O quê | Arquivo |
| --- | --- |
| Tokens (fonte única) | `public/css/tokens.css` |
| Ponte Tailwind → tokens | `app/src/index.css` (`@import "../../public/css/tokens.css"` + `@theme inline`) |
| Componentes React | `app/src/components/ui/` |
| Vitrine | `public/css/tokens-demo.html` |
| Favicon e ícones | `app/public/favicon.svg`, `public/favicon.ico`, `public/images/icons/` |

Páginas estáticas usam `<link rel="stylesheet" href="/css/tokens.css">` e as variáveis semânticas direto no CSS. O app usa as classes do Tailwind, que já apontam para os mesmos tokens.

## Tokens

Duas camadas. Os **primitivos** (`--izi-*`) são valores crus e não devem aparecer em página nem em componente. Os **semânticos** são o que se usa.

| Semântico (CSS) | Classe Tailwind | Valor | Uso |
| --- | --- | --- | --- |
| `--surface-page` | `bg-background` | `#FBF8F2` | fundo da página |
| `--surface-raised` | `bg-card`, `bg-popover` | `#FFFFFF` | cartão, campo, diálogo |
| `--surface-sunken` | `bg-muted`, `bg-secondary` | `#F3EEE4` | faixas, cabeçalho de tabela, hover neutro |
| `--surface-inverse` | `bg-inverse` + `text-inverse-foreground` | `#0A4268` | rodapé, chamada final |
| `--text-strong` | `text-foreground` | `#211D18` | títulos e corpo |
| `--text-default` | `text-body` | `#4F483E` | corpo secundário, lide |
| `--text-muted` | `text-muted-foreground` | `#6B6357` | apoio, legenda, placeholder |
| `--border-subtle` | `border-border` (padrão de `border`) | `#E2DACB` | divisórias, contorno de cartão |
| `--border-strong` | `border-border-strong` | `#CDC3B1` | botão de contorno |
| `--border-control` | `border-input` | `#8A8170` | campos de formulário (3,85:1) |
| `--primary` / `--primary-hover` | `bg-primary`, `text-primary`, `bg-primary-hover` | `#0B6BA8` / `#095786` | ação principal, link |
| `--primary-soft` | `bg-primary-soft`, `bg-accent` + `text-primary-soft-foreground` | `#E1F0F8` | informação, item ativo |
| `--highlight` / `--highlight-hover` | `bg-highlight` + `text-highlight-foreground` | `#F4A21C` / `#DE8F0E` | destaque quente, **sempre com texto escuro** |
| `--highlight-soft`, `--highlight-text` | `bg-highlight-soft`, `text-highlight-text` | `#FDF0D5`, `#9A4A06` | fundo suave; destaque como texto |
| `--success` / `--success-soft` | `text-success`, `bg-success-soft` | `#1B7446` / `#E3F3E8` | concluído, salvo |
| `--warning` / `--warning-soft` | `text-warning`, `bg-warning-soft` | `#8A5300` / `#FCEFC9` | pendência, prazo |
| `--danger` / `--danger-soft` | `text-destructive`, `bg-destructive-soft` | `#B42318` / `#FCE8E4` | erro, ação destrutiva |

**Raios** — três: `--radius-tag` 4px (`rounded-sm`), `--radius-control` 8px (`rounded-md`/`rounded-lg`), `--radius-card` 12px (`rounded-xl` em diante), mais `rounded-full`.
**Sombra** — uma: `--shadow-raised` (`shadow-md`/`lg`/`xl`), só para o que flutua. `shadow-sm` e `shadow-xs` não desenham nada.
**Tipografia** — títulos em Outfit (`font-display`, pesos 700/800), corpo em Space Grotesk. Escala fechada: 12, 14, 16, 18, 20, 24, 30, 36, 48, 60 (`text-xs` … `text-6xl`).
**Espaçamento** — base 4px (`--space-1` … `--space-24`; no Tailwind, a escala normal).
**Controles** — alturas 36 / 40 / 48px (`--control-sm/md/lg`), iguais em botão e campo.

O azul primário é `#0B6BA8`, vizinho mais escuro do `#0284C7` histórico: o antigo dava 4,1:1 com texto branco (reprova AA); o novo dá 5,7:1. O `#0284C7` fica como primitivo (`--izi-blue-500`) só para ilustração.

### Contraste medido (WCAG 2.1; AA pede 4,5 para texto e 3 para borda de controle)

| Combinação | Razão |
| --- | --- |
| Texto forte sobre página / elevada / rebaixada | 15,8 / 16,8 / 14,5 |
| Texto padrão sobre página / elevada | 8,5 / 9,0 |
| Texto de apoio sobre página / elevada / rebaixada | 5,6 / 5,9 / 5,1 |
| Branco sobre primário / primário-hover | 5,7 / 7,7 |
| Primário (link) sobre página / elevada / rebaixada | 5,4 / 5,7 / 4,9 |
| Primário-soft-foreground sobre primário-soft | 6,6 |
| Tinta sobre destaque / destaque-hover | 8,0 / 6,4 |
| Destaque-texto sobre página / destaque-soft | 5,9 / 5,5 |
| Texto sobre inversa; destaque sobre inversa | 9,9 / 5,0 |
| Sucesso sobre elevada / sucesso-soft | 5,8 / 5,0 |
| Alerta sobre elevada / alerta-soft | 6,3 / 5,5 |
| Erro sobre elevada / erro-soft | 6,6 / 5,6 |
| Borda de campo sobre elevada / página | 3,9 / 3,6 |

## Componentes (`@/components/ui/…`)

| Componente | Quando usar |
| --- | --- |
| `Button` | Toda ação. `size`: `sm` 36px (listas, barras), padrão 40px, `lg` 48px (CTA). `variant`: `default` (uma ação principal por bloco), `highlight` (a chamada quente, uma por tela), `outline`, `secondary`, `ghost`, `destructive`, `link`. |
| `Field` | Sempre que houver um campo: `<Field label help error required>` com um `Input`/`Textarea`/`Select` dentro. Liga rótulo, ajuda e erro ao controle sozinho. |
| `Input`, `Textarea`, `Select` | Os controles. `Select` é nativo de propósito. Fora de um `Field`, passe `aria-label`. |
| `Card` | Contêiner de conteúdo. `tone="raised"` (padrão, branco com borda) ou `tone="sunken"` (apoio). Não aninhe cartões. |
| `Badge` | Etiqueta curta. Status: `info`, `success`, `warning`, `destructive`; `highlight` para "novo"; `secondary`/`outline` para metadado. |
| `Dialog` | Confirmação ou formulário curto que interrompe a tarefa. Sempre com `DialogTitle`. |
| `Sheet` | Painel lateral (menu no celular, detalhe). |
| `Tabs` | Alternar vistas do mesmo conteúdo — não é navegação entre páginas. |
| `Table` | Dados tabulares. Dê nome com `aria-label` ou `TableCaption`. |
| `toast` | Retorno de uma ação já feita (salvo, falhou). |

## Regras

- Use só classes semânticas (`bg-primary`, `text-muted-foreground`, `bg-success-soft`…). **Nada de cor crua do Tailwind** (`amber-500`, `sky-100`, `slate-900`) nem hexadecimal em `className`/`style`.
- Sem gradiente decorativo, sem `backdrop-blur`, sem sombra colorida. Sombra só no que flutua.
- Sem tamanho de texto arbitrário (`text-[0.65rem]`). O menor é `text-xs`.
- Não corrija `Button` com `className` de altura, raio ou padding; escolha o `size`. `className` é para posição (`w-full`, `mt-4`).
- O destaque quente aparece uma vez por tela e leva texto escuro, nunca branco.
- Estado nunca só pela cor: escreva-o (o `Badge` diz "Pendente").
- Ícones são do `lucide-react`. Emoji não é ícone.
- Token novo entra primeiro em `tokens.css` (primitivo → semântico) e depois em `@theme` no `index.css`.

## O que as próximas etapas precisam migrar

O remapeamento já mudou o visual de base sem tocar nas páginas, mas elas ainda contornam o sistema:

1. **Cores cruas** — cerca de 315 usos em `app/src` (amber 89, sky 71, emerald 69, slate 32, violet 21, rose 11, outras 20). Trocar por semânticas; o violeta não tem equivalente e deve sair.
2. **`inputClass` copiado** — `pages/app/conteudo.tsx`, `filhos.tsx`, `turmas.tsx`, `pages/contato.tsx`, `pages/onboarding.tsx` (e 17 arquivos com `<input>/<select>/<textarea>` crus). Trocar por `Field` + `Input`/`Select`/`Textarea`.
3. **Botões corrigidos na mão** — `h-14 rounded-2xl px-8/px-10 text-base` em `home/hero.tsx` e `home/contact-cta.tsx`, e demais `className` de tamanho: usar `size="lg"`.
4. **Gradientes (21) e `backdrop-blur` (3)** — `layout/banner-instalar.tsx`, `layout/site-header.tsx`, `dashboard/dashboard-layout.tsx`, `dashboard/project-visual.tsx`, `pages/planos.tsx` e telas do painel (aluno, tutor, quiz, ranking, filhos, assistente, copiloto).
5. **Tamanhos arbitrários** — 59 usos (`text-[0.65rem]`, `[0.7rem]`, `[0.6rem]`, `[9px]`): subir para `text-xs`.
6. **Raios e sombras** — `rounded-2xl`/`3xl` (170 usos) já renderizam 12px e `shadow-sm` (65) já não desenha; limpar as classes para `rounded-xl` e remover as sombras mortas e as `shadow-primary/*`.
7. **Tabelas (5 arquivos), abas e modais feitos à mão** — trocar por `Table`, `Tabs`, `Dialog`. `Card` e `Badge` quase não são usados: adotar.
8. **Páginas estáticas** — `public/css/guias.css`, `shell.css`, `dashboard-premium.css` e estilos inline ainda têm paleta e fontes próprias (Inter, Plus Jakarta, `#0ea5e9`). Passar a carregar `/css/tokens.css`. O aviso de cookies e o rodapé usam azul-ardósia frio.
9. **Marca** — o logotipo completo continua em PNG 512px (`public/images/logo.png`). O símbolo do favicon foi traçado a partir dele e tem bordas irregulares em tamanho grande; falta o arquivo vetorial original (ou um redesenho aprovado). `theme-color` das páginas estáticas e referências a `/images/logo.png` como ícone (`public/*.html`, `sw.js`, `scripts/`) precisam apontar para os novos ícones. `app/public/izicode-logo.png` e `public/images/logo2.png`/`logocomfundo.png` são duplicatas a consolidar.
