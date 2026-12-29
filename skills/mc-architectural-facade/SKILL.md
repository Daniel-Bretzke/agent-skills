---
name: mc-architectural-facade
description: Architectural facade composition, 5x5 coupled modular grammar, 4-plane depth layering, NY rooftops, fire escapes and elevated viaduct design for Minecraft cities. Use whenever designing or reviewing building exteriors, kits, roofs, bridges or elevated walkways to prevent generic box-by-code builds.
---

# mc-architectural-facade — Design de Fachadas, Profundidade & Telhados

Esta skill elimina o aspecto de "caixas retangulares geradas por loop" aplicando gramática arquitetônica real de Nova York / Brooklyn (1890–1940) e padrão Greenfield no Minecraft.

## 1. Regras Fundamentais Anti-Caixa
1. **100% Paredes Retas (X/Z):** Nenhuma parede torta ou diagonal. Complexidade vem de plantas em **L, U, H**, recuos verticais (*setbacks*) e acoplamento de volumes retangulares em alturas diferentes.
2. **Método `5 × 5` Acoplado (Vão Ímpar de 3):**
   - Eixos estruturais em múltiplos de `5` (`0, 5, 10, 15...`) deixam vãos livres de `3` blocos, permitindo centralização exata de portas, janelas, toldos, arcos e luminárias sem números quebrados.
   - Pé-direito obrigatório: **Térreo comercial/público = `5` blocos livres**; **Andares superiores = `4` blocos livres**; **Laje/entreforro = `1` bloco**.
3. **Tripartição Clássica (Regra dos 3 Terços):**
   - **Base (Térreo):** material visualmente mais pesado (pedra/concreto escuro/tijolo escuro), vitrines amplas recuadas, portas urbanas (`mcwdoors`), toldos e entrada de lobby distinta da loja.
   - **Corpo (Andares-tipo):** ritmo vertical de pilastras + faixas horizontais (*spandrels*) escondendo a laje entre andares + janelas sempre recuadas.
   - **Coroamento (Topo):** cornija projetada `+1`, platibanda de `1–2` blocos e elementos técnicos de telhado.

## 2. Regra dos 4 Planos de Profundidade (Zero Parede Chapada)
Todo módulo de fachada trabalha em 4 planos relativos ao corpo da parede (`0`):
- **Plano `+1` (Saliente):** pilastras de canto, molduras verticais, cornija superior, toldos, placas de loja e escadas de incêndio metálicas.
- **Plano `0` (Alvenaria Limpa):** corpo principal em tijolo normal vanilla, pedra/tijolo de pedra ou concreto limpo validado no `palette_registry.json`.
- **Plano `-1` (Recuo de Esquadria):** peitoril (escada/laje), verga superior e **vidro normal vanilla** (nunca rente à face externa!).
- **Plano `-2` (Profundidade Interna):** cortinas/divisórias/luminárias suaves visíveis através do vidro à noite.

## 3. Elementos Obrigatórios da Silhueta de Nova York
- **Recuos Verticais (*Setbacks*):** Torres acima de 7 andares devem recuar `2–5` blocos em um ou dois patamares superiores, criando silhueta escalonada real.
- **Escadas de Incêndio (Brooklyn / Baixo Leste / Quarentena):** plataformas em grades/lajes limpas + corrimãos de barras de ferro + lances inclinados conectando andares voltados para o beco ou fachada secundária.
- **Telhados Técnicos (Proibido Laje Lisa e PROIBIDO Caixa d'Água de Madeira):** toda cobertura grande combina elementos metálicos/concreto/pedra coerentes:
  - Casa de máquinas do elevador (descentralizada, concreto/pedra, com porta de acesso real no piso correto);
  - Reservatório técnico metálico/industrial ou torre de resfriamento/HVAC (concreto cinza/ferro/pedra — **NUNCA** caixa d'água feita de madeira);
  - Dutos, claraboias fechadas e antenas metálicas;
  - **ZERO vãos entre slabs e blocos:** toda cornija, peitoril ou platibanda em slab `+1` deve ter bloco sólido atrás no plano `0` (nunca deixar frestas abertas na parede/teto).
- **Vias Elevadas (Metrô Elevado sem Minecarts):**
  - Pórticos transversais limpos a cada `10–12` blocos (usando apenas pilares/vigas aprovados no `palette_registry.json` — proibido `ie:steel_scaffolding_standard`);
  - Tabuleiro de `7` blocos com guarda-corpos laterais, piso industrial de passarela tática e estações cobertas com escadaria descendo para a calçada.

## 4. Desgaste Pós-Apocalíptico Controlado (Sem Poluição Visual)
- **Centro / Brooklyn:** desgaste sutil — `cracked_stone_bricks` apenas junto à base/pilastras (máx. 8–10%), 1 em cada 10–12 vidros quebrados, iluminação limpa funcionando.
- **Baixo Leste (Cortiços):** fachadas mais gastas, escadas de incêndio densas, manchas discretas perto do chão, iluminação mais fria/esparsa.
- **Quarentena:** janelas mais quebradas, barricadas pontuais de madeira/ferro em portas térreas, postes alternados apagados.
