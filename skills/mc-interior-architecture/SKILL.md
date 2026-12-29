---
name: mc-interior-architecture
description: Functional interior architecture, floorplan design by building purpose, vertical circulation cores, modded furniture placement and sealed cuboid-ready apartments/shops for BASE 43 (DaniDevCore / DaniDevAdditions). Use whenever designing or validating building interiors.
---

# mc-interior-architecture — Arquitetura de Interiores & Plantas Funcionais

Esta skill garante que **nenhum prédio seja uma casca vazia ou sala genérica**. Todo edifício nasce de sua **planta baixa funcional** antes de receber fachada.

## 1. Regras Estruturais Internas (Com Asserts Obrigatórios — Zero Bugs de Altura/Enterramento)
- **Matemática de Andar Travada (`FloorSpec`):**
  - `floorY` = laje sólida do piso (NENHUM móvel, porta ou parede termina enterrado dentro de `floorY`!);
  - `interiorMinY = floorY + 1` = nível exato onde ficam pés dos móveis, portas (`half=lower`) e jogador;
  - `interiorMaxY = floorY + clearHeight` = nível livre máximo (onde ficam painéis de luz de teto, NUNCA dentro da laje de teto!);
  - `clearHeight` obrigatório: **`5` blocos livres** no térreo comercial/público e **`4` blocos livres** nos andares superiores (aborta o build se `< 4`!);
  - `ceilY = interiorMaxY + 1` = laje sólida de teto/entreforro separando os andares.
- **Regras de Mobiliário Multi-Bloco & Bancadas:**
  - **PROIBIDO** colocar itens de bancada (`cash_register`, `commercial_coffee_machine`, monitores) no chão (`interiorMinY`); devem sempre ficar em `interiorMinY + 1` sobre um balcão/mesa sólido em `interiorMinY`!
  - **PROIBIDO** colocar metade de blocos multi-parte (`doors`, `drinks_fridge`, `bakery_display_counter`, `elevator_door`, `hospital_bed`, `grocery_shelf`, `vintage_street_lamp`): usar SEMPRE montadores tipados (`block_assemblers.mjs`) que colocam 100% dos blocos/partes (`primary=true/false`, `half=lower/upper`, `segment=0/1/2`, `shape=left/middle/right`).
  - **PROIBIDO** deixar salas/lojas 80% vazias com "itens jogados": cada ambiente precisa de composição coerente completa (balcão contínuo, prateleiras/armários na parede, mesas+cadeiras agrupadas, iluminação, circulação limpa).
- **Núcleo Vertical Obrigatório:** Prédios de 3+ andares devem possuir núcleo contínuo do térreo à cobertura com escadaria real navegável (degraus ligando andar a andar!) + poço de elevador fechado + hall de distribuição.

## 2. Plantas Mínimas Obrigatórias por Tipologia
1. **Prédio de Escritórios:** recepção + sala de espera no térreo; nos andares: secretaria, salão de estações/baias de trabalho, sala de reunião fechada com mesa longa, copa + banheiros ao lado do núcleo e sala do chefe de esquina.
2. **Biblioteca Pública:** balcão de atendimento/empréstimo, salão principal (preferencialmente pé-direito duplo com mezanino) com corredores de estantes, mesas longas de leitura/estudo e área separada de arquivo/acervo.
3. **Hospital Grande (4–5 andares, planta em H):** térreo com acesso de ambulância + recepção/triagem + sala de espera + farmácia interna; 2º andar com enfermarias amplas (espaço real para múltiplas macas e posto de enfermagem); 3º andar com corredor de consultórios e sala de exames; 4º andar com centro cirúrgico (lavabo + salas cirúrgicas) e laboratório; cobertura com heliponto.
4. **Shopping Center:** átrio central aberto de 3 andares com claraboia e escadarias; 10–14 lojas internas fechadas e vendáveis nos 2 primeiros pisos; praça de alimentação ampla + banheiros no 3º piso.
5. **Supermercado:** frente com linha de caixas (`CraftDistrict`), salão com corredores paralelos de gôndolas, balcões de açougue e padaria ao fundo e porta de serviço ligando ao depósito/doca de estoque.
6. **Banco Central / Prefeitura / Quartel / Estação da Mina:**
   - Banco: guichês blindados, gerência e cofre (`SecurityCraft`).
   - Prefeitura: escadaria/colunata, plenário de votação, secretaria e Gabinete do Prefeito.
   - Quartel B.A.S.E.: garagem tática (`Automobility`), recepção, sala de briefing, arsenal e celas (`SecurityCraft`).
   - Estação da Mina: saguão metálico alto, controle de carga e acesso estruturado ao elevador dos 6 níveis.

## 3. Padrão "Core-and-Shell" para Imóveis Vendáveis (Cuboids `DaniDevCore`)
Todo apartamento ou loja destinado a venda para jogadores deve ser **100% fechado, selado e com caixa delimitadora limpa (`minX, minY, minZ -> maxX, maxY, maxZ`)**:
- **Apartamento Padrão (Brooklyn / Midtown / UH1 / UH2 — `11×13` a `13×15` interno):**
  - Porta única para o corredor do prédio (sem furos para vizinhos ou teto);
  - 4 cômodos reais divididos por paredes internas: **sala**, **cozinha**, **quarto (1 ou 2)** e **banheiro** mobiliados com `Refurbished Furniture`, `Handcrafted`, `Macaw's Furniture`, `Macaw's Doors` e `Redeco`.
- **Apartamento Econômico / Cortiço (Baixo Leste — `7×9` a `9×11` interno):**
  - Fechado e selado para cuboid barato; layout compacto (sala/quarto integrado + kitchenette simples + banheiro pequeno + janela para beco/escada de incêndio).
- **Loja Térrea Vendável (`9×11` a `13×11` interno):**
  - Vitrine voltada para a calçada, porta frontal própria, área de atendimento/balcão e pequena sala de estoque nos fundos; totalmente isolada do hall residencial acima.
- **Exportação de Metadados:** sempre registrar em JSON cada imóvel construído com `id`, `distrito`, `tipo`, `faixa_preco` (`economico`, `padrao`, `comercial`, `industrial`) e coordenadas exatas do cuboid.
