---
name: mc-urban-design-ny
description: Urban design, district zoning, street hierarchy, skyline silhouette and environmental storytelling rules for building dense New York / Brooklyn post-apocalyptic Minecraft cities (BASE 43 cidade_v2). Use whenever planning districts, lots, streets, bridges, waterfronts, density transitions or urban storytelling.
---

# mc-urban-design-ny — Design Urbano & Zoneamento Estilo Nova York

Esta skill define as regras de urbanismo e composição espacial para metrópoles densas e pós-apocalípticas no Minecraft (foco principal: `cidade_v2` do BASE 43, 2048×2048).

## 1. Regra Geométrica Inviolável: Ruas Orgânicas, Construções 100% Retas
- **Ruas arteriais, avenidas diagonais (estilo Broadway) e costas/canais** podem curvar ou correr em diagonal.
- **100% das construções e paredes devem ser estritamente ortogonais nos eixos X e Z (0°/90°/180°/270°).**
- **PROIBIDO** criar paredes tortas ou fachadas serrilhadas em diagonal.
- Quando uma avenida diagonal ou costa recortada cruza lotes ortogonais, o prédio permanece 100% reto em X/Z e o espaço residual vira **calçada escalonada, praça de esquina, escadaria externa, quiosque, canteiro seco ou recuo limpo**.

## 2. Geografia de Arquipélago Real (Zero Polígonos Simples)
- Nunca gerar ilhas redondas, ovais ou polígonos simples de poucos vértices.
- Usar costas fractais com enseadas, penínsulas, canais estreitos penetrando os bairros (estilo Gowanus Canal / Newtown Creek), aterro portuário retilíneo contrastando com margens naturais e **massa continental fechando o horizonte** (Palisades).
- Relevo suave e urbano (`Y=57` água; vias `Y=60..78`; colinas periféricas até `Y=82`).

## 3. Densidade Real, Ecossistemas Fechados e Silhueta (Skyline)
- **Mistura obrigatória de alturas lado a lado:** Nunca alinhar prédios vizinhos com a mesma altura. Exemplo em Midtown: prédio histórico de 26–36b espremido entre torres de 55–85b com recuos (*setbacks*).
- **Transição orgânica entre distritos:**
  1. **New Manhattan (Cânion Vertical):** 45–95b misturado com 22–42b, colados parede-com-parede.
  2. **Baixo Leste — Cortiços / Tenements (dentro da Ilha Central):** bolsão hiper-denso popular (12–28b, vielas 3–4b, apartamentos econômicos baratos onde clandestinos naturalmente se concentram).
  3. **West Brooklyn:** transição de 30–48b no waterfront para Brownstones/mistos de 16–34b com becos de 3b.
  4. **East Ironworks & Porto Noroeste:** galpões largos (14–36b), chaminés, guindastes, docas retilíneas e Estação da Super Mina (6 níveis).
  5. **Grande Ilha Sul:** contraste interno entre **Zona de Quarentena** (leste, ruas de 5b, hordas, 16–40b) e **South Heights** (oeste, menos prédios, lotes residenciais maiores no morro `Y=72..78`).
  6. **Ilha Clandestina (SE):** vielas fechadas, doca velha e Mercado Negro.
  7. **Palisades (Costa Continental Oeste):** baixa densidade periférica fechando o horizonte.

## 4. Hierarquia Viária ("Zombie-First Urbanism")
- **Avenidas arteriais:** `7` blocos de pista + `2–3` blocos de calçada por lado.
- **Ruas locais:** `5` blocos de pista + `2` blocos de calçada (estreitas para hordas lotarem e gerarem tensão).
- **Becos de serviço:** `3` blocos entre fundos de lotes (rotas táticas, lixeiras, fundos de lojas e escadas de incêndio).
- **Proibições rígidas:** Zero veículos feitos de blocos (usamos `Automobility`), zero minecarts (vias elevadas são arquitetura/passarela tática) e zero vibe de vila verde/floresta tropical.

## 5. Checklist Rápido Antes de Aprovar um Quarteirão
1. Todos os prédios têm paredes 100% retas em X/Z?
2. Lotes vizinhos variam em altura, largura e estilo sem virar "blocos uniformes"?
3. Existe beco de serviço de 3b ou pátio interno quebrando a massa?
4. A largura das ruas respeita `5–7` blocos de pista com espaço limpo para `Automobility` e hordas?
5. O nível de abandono/iluminação condiz com o distrito (ativo desgastado no Centro/Brooklyn, precário no Baixo Leste, apagado/barricado na Quarentena)?
