---
name: pesquisa-e-solucao
description: Use whenever the user asks for "pesquisa e solução" or wants external research, real-world references, similar bug reports, and proven architectural solutions before changing code. Strictly read-only until the user approves the plan.
---

# Pesquisa e Solução

Protocolo estruturado para investigar problemas recorrentes, decisões de arquitetura ou bugs difíceis usando evidência externa antes de escrever código.

## Regra central
- **Estritamente read-only** até o usuário aprovar explicitamente o plano proposto. Nunca editar código, compilar ou publicar durante a pesquisa.

## Fluxo obrigatório (5 passos)

### 1. Diagnóstico local (somente leitura)
- Inspecionar os arquivos, configs e logs relevantes para capturar:
  - Stack exata (linguagem, versão, engine/framework, mods/dependências críticas).
  - Sintoma real observado vs. comportamento esperado.
  - Por que as tentativas anteriores falharam (causa raiz, não sintoma superficial).

### 2. Pesquisa externa direcionada
- Executar buscas objetivas com `search_web` (e leitura de docs/issues quando útil) atrás de:
  - Relatos reais de problemas idênticos (GitHub Issues, fóruns de gamedev/modding, Stack Overflow, Reddit técnico).
  - Soluções consagradas pela comunidade e por projetos open-source maduros.
  - Compatibilidade com dependências sensíveis do projeto (ex.: Embeddium + Oculus, Forge 1.20.1, Electron, etc.).
- Citar as referências concretas encontradas; não inventar bibliotecas, APIs ou métodos sem confirmar a versão exata.

### 3. Síntese arquitetural e comparação
- Comparar pelo menos 2–3 abordagens com:
  - Prós, contras e custo de manutenção.
  - Riscos de compatibilidade/regressão.
  - Recomendação clara explicando por que a escolhida elimina a **raiz** do problema (e por que workarounds rápidos falham).

### 4. Guardrails determinísticos e autoverificação
- Propor o mecanismo executável que impede o erro de voltar:
  - Build gate / linter / assert automático (que falha o build se violar a regra).
  - Verificação real no ambiente-alvo (ex.: `javap` no JAR mapeado, screenshot real do framebuffer, teste automatizado, preview local).

### 5. Plano em fases e aprovação
- Entregar um plano enxuto em fases, com arquivos impactados, riscos específicos e critérios de aceite claros.
- Aguardar a ordem explícita do usuário antes de executar qualquer alteração.
