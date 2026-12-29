---
name: mc-palette-curator
description: Material palette curation, visual block verification (Block Swatch Lab), vanilla visual harmony, anti-block-vomit enforcement and strict block blacklist for BASE 43 (Minecraft 1.20.1 modded with Embeddium + Oculus). Use before choosing or placing any blocks.
---

# mc-palette-curator — Curadoria de Paleta Modded & Anti-Block-Vomit

Esta skill proíbe escolher blocos "pelo nome do ID" sem validação visual prévia no jogo real (Embeddium + Oculus).

## 1. Regra de Ouro: Block Swatch Lab Primeiro
- **NUNCA** introduzir um bloco modded novo em um prédio sem antes colocá-lo no **Block Swatch Lab**, fotografar in-game com `win-screenshot` (dia e noite, sob Oculus) e registrá-lo como `APPROVED` no `palette_registry.json`.
- Todo bloco precisa harmonizar visualmente com a arte **Vanilla** — nada de texturas super-ruidosas, metálicas poluídas ou destoantes.

## 2. Regra 60 / 30 / 10 (Zero Block Vomit)
Toda fachada ou piso segue distribuição limpa e legível:
- **60% Material Primário:** bloco base contínuo e limpo (ex.: `minecraft:bricks`, `minecraft:stone_bricks`, `minecraft:smooth_stone`, concreto/terracota coerente).
- **30% Variação Estrutural Coerente:** pilares, molduras, cornijas, peitoris e variação sutil da mesma família (ex.: `polished_andesite`, `deepslate_bricks`, `stone` + `andesite` na calçada, `cracked_stone_bricks` pontual na base).
- **10% Acento Funcional & Desgaste:** vidros normais vanilla, portas `mcwdoors`, grades/barras de ferro, detalhes urbanos `craftdistrict` e desgaste controlado.
- **PROIBIDO** misturar blocos sem relação de material/cor (ex.: `stone_bricks` com `mud_bricks`, ou salpicar 5 blocos aleatórios em uma parede).

## 3. Regras Travadas do Projeto BASE 43
- **Calçada:** bloco vanilla sem bordas com variação cinza sutil e coerente (`stone` + `andesite` + `light_gray_concrete`; **PROIBIDO** pó de concreto/terracota).
- **Janelas:** **vidro normal vanilla** (`glass`/`pane`, `gray_stained_glass`/`pane`, `light_gray_stained_glass`/`pane`, `white/black_stained_glass`/`pane`). **PROIBIDO `tinted_glass`** e vidros gradeados de mods.
- **Quartzo:** usar **SEMPRE `minecraft:smooth_quartz`** (nunca `quartz_block` com bordas).
- **Blocos com separação/borda em todos os cantos** (`polished_deepslate`, `polished_andesite`, `smooth_stone`): **PROIBIDO usar em paredes inteiras!** Usar SOMENTE em **pilastras, vigas, colunas, molduras estruturais e meio-fio**.
- **`chiseled_stone_bricks`:** muito carregado -> nunca em paredes/faixas contínuas, no máximo detalhe pontual raro.
- **Tijolos e alvenaria limpa (paredes inteiras):** `bricks`, `stone_bricks` (+ máx. 8% `cracked_stone_bricks`), `deepslate_bricks`, `smooth_quartz`, `smooth_sandstone`, `calcite`, `white_concrete`, `light_gray_concrete`, `gray_concrete`.
- **Postes de rua:** `craftdistrict:lighting_vintage_street_lamp` montado sobre muro de `minecraft:stone_bricks` (`stone_brick_wall`) **COM TODOS OS SEGMENTOS INCLUINDO A CABEÇA ILUMINADA** (lidos do `blockstates/*.json` real).
- **Iluminação:** sempre luz limpa (`lighting_led_ceiling_panel`, `lighting_industrial_pendant`, lanternas limpas).

## 4. Lista Negra Inviolável (Bloquear em Qualquer Script/Linter)
Nunca usar nenhum destes blocos:
- `immersiveengineering:concrete_brick`
- `immersiveengineering:steel_scaffolding_standard`
- `immersiveengineering:concrete_tile`
- `minecraft:mud_bricks`
- `create:cut_granite_bricks`
- `create:small_deepslate_bricks`
- `create:industrial_iron_window_pane`
- `create:ornate_iron_window_pane`
- `minecraft:shroomlight`
- `minecraft:ochre_froglight`
- **Todas as `minecraft:*terracotta`** (proibidas!)
- **Todos os `minecraft:*_concrete_powder`** (pó proibido!)
- **`minecraft:tinted_glass`** (proibido!)
- **`minecraft:basalt`, `minecraft:polished_basalt`, `minecraft:smooth_basalt`** (proibidos!)
- **`minecraft:quartz_block` / `quartz_bricks`** (usar `smooth_quartz`!)

## 5. Gate Automático Obrigatório
Antes de exportar qualquer `.schem`, `.litematic` ou `.mcfunction`, rodar um verificador contra o `palette_registry.json` que **aborta imediatamente** se encontrar:
1. Qualquer ID presente na lista negra;
2. Qualquer ID de mod não listado como `APPROVED` no registro;
3. Contagem de *block-entities* acima do orçamento do lote.
