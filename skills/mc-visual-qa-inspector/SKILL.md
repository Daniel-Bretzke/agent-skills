---
name: mc-visual-qa-inspector
description: Automated closed-loop visual inspection protocol for Minecraft builds using BlueMap 3D web viewer + local Minecraft client (Embeddium/Oculus) + RCON camera rig + win-screenshot MCP. Use whenever verifying palettes, pilot districts, buildings or interiors before approving for production.
---

# mc-visual-qa-inspector — Inspeção Visual Automatizada & Crítica de Design

Esta skill fecha o ciclo "construir -> fotografar -> analisar -> corrigir" para que a IA nunca trabalhe no escuro nem entregue construções genéricas.

## 1. Arquitetura de Três Camadas ("Olhos da IA" — Zero-Modpack por Padrão)
1. **Camada 1 — BlueMap 5.0 CLI Standalone Headless (Uso Diário — ZERO Minecraft aberto):**
   - `D:\mods\cidade_v2_studio\bluemap_studio\bluemap-cli.jar` (Java 17, `-mc 1.20.1`) carregando os 10 JARs dos mods de construção/decoração em `config/packs/` + `00_minecraft_1.20.1.jar`.
   - `anvil_writer.mjs` usa `blockstate_defaults.json` (3.476 blocos extraídos dos JARs) para gravar chunks Anvil 1.20.1 com 100% de fidelidade de blockstates e renderizar em ~20 segundos em `http://127.0.0.1:8100/`.
   - Inspeção direta via `browser` subagent em câmera perspectiva e Free-Flight (incluindo interiores com `render-caves`).
2. **Camada 2 — Cortes 2D de Planta Baixa & Prancha de Texturas Reais:**
   - `render_swatch_sheet.mjs` (texturas 3×3 extraídas dos JARs) e `render_floorplans.mjs` (cortes horizontais por andar com cômodos, mobiliário e limites de cuboids vendáveis) para validação rápida no chat.
3. **Camada 3 — Fotografia Real In-Game (Embeddium + Oculus + `win-screenshot` — Apenas Marcos Grandes):**
   - Reservada para a validação final de marcos grandes (ex.: fechamento do Piloto #1 ou de um bairro completo) via cliente local + RCON/datapack + `win-screenshot`.

## 2. Protocolo das 8 Câmeras Obrigatórias por Prédio / Quarteirão
1. **CAM 1 — Olho Humano na Calçada (Dia, `Y_chao + 1.6`, pitch `-25°`):** avalia sensação de cidade densa/superpopulada, profundidade da fachada, calçada e entrada térrea.
2. **CAM 2 — Olho Humano na Calçada (Noite, `/time set 15000`):** avalia iluminação limpa, postes `craftdistrict:lighting_vintage_street_lamp`, janelas acesas/apagadas e atmosfera apocalíptica.
3. **CAM 3 — Vista de Beco de Serviço:** avalia tensão claustrofóbica, escadas de incêndio, tubos e fundos das lojas.
4. **CAM 4 — Silhueta / Skyline 45° Aéreo:** avalia variação real de alturas entre vizinhos, *setbacks* e ausência de blocos uniformes.
5. **CAM 5 — Telhados & Viaduto Elevado:** avalia presença de caixas d'água, casa de máquinas, HVAC e proporção do viaduto (sem minecarts).
6. **CAM 6 — Interior Térreo:** avalia leitura imediata do propósito (recepção, loja, átrio, triagem).
7. **CAM 7 — Interior Funcional Principal:** avalia densidade de mobiliário, circulação e realismo dos cômodos.
8. **CAM 8 — Unidade Vendável Fechada:** confirma selamento completo, privacidade, cômodos reais e aderência ao cuboid do `DaniDevCore`.

## 3. Rubrica Visual Binária (PASSA / REPROVA — Proibido Confiar Apenas em Texto)
- **Obrigação de Olhar com os Próprios Olhos:** NUNCA aprovar um prédio baseando-se apenas em resumo textual de subagente ou apenas em 1 print externo. O coordenador DEVE ler via `read_file` os prints reais das mesas/móveis, escadarias, interiores e exterior antes de apresentar ao usuário.
- **Gates Determinísticos Obrigatórios (antes mesmo de abrir o BlueMap):**
  1. `validate_palette.mjs` sem violações;
  2. `runStructuralAssertions()` (zero móveis sem pernas/base, zero blocos multi-parte pela metade, zero itens de bancada no chão, zero portas/móveis enterrados);
  3. `verifyWalkability()` BFS 3D provando que um jogador de `1×2×1` sai da calçada e alcança a pé 100% dos andares, escadarias, cômodos e telhados!

Qualquer item marcado como **REPROVA** bloqueia a promoção do módulo/setor e gera correção cirúrgica antes de seguir:
- [ ] **Zero Caixa por Código:** fachada tem tripartição clara e pelo menos 3 planos de profundidade?
- [ ] **100% Paredes Retas X/Z:** todas as paredes das construções são estritamente ortogonais?
- [ ] **Paleta Limpa (Zero Block Vomit):** zero blocos da lista negra, vidros vanilla normais, harmonia visual sob Oculus?
- [ ] **Propósito Interno Real:** cômodos condizem com a função do prédio e têm circulação humana?
- [ ] **Escala de Horda / Automobility:** ruas limpas de `5–7` blocos sem carros de blocos e sem minecarts?
- [ ] **Performance Segura:** sem excesso de partículas/tile entities visíveis derrubando FPS?

## 4. Registro de Evidência
Salvar os prints de cada rodada em `D:\mods\cidade_v2_studio\qa_renders\<setor_ou_predio>\` numerados (`cam01_day_street.jpg` .. `cam08_unit.jpg`) junto com um resumo `qa_report.md` listando o veredito e as correções aplicadas.
