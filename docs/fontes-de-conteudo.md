# 📚 Fontes de Conteúdo e Licenças — PG PLAY

Este documento registra **de onde vem** o conteúdo dos pacotes não-bíblicos do PG PLAY, **sob qual licença** e **como regenerá-lo**. Spec de origem: [`specs/041-rf28-pacotes-wikidata/`](../specs/041-rf28-pacotes-wikidata/spec.md) (Issue `#112`, `RF28`).

> O app funciona **100% offline**: todo o conteúdo abaixo é gerado em tempo de desenvolvimento e gravado em arquivos estáticos em `src/infra/datasources/`. Nenhuma dessas fontes é consultada pelo app em execução.

---

## 1. Fontes e licenças

| Fonte | O que fornece | Licença | Vai para o app? |
| :--- | :--- | :--- | :--- |
| **[Wikidata](https://www.wikidata.org/)** | Rótulos em português (palavras/nomes) e fatos do Quiz: capital (`P36`), continente (`P30`), moeda (`P38`), idioma oficial (`P37`), autor (`P50`), pintor (`P170`), símbolo químico (`P246`), datas (`P580`/`P585`) e data de óbito (`P570`) | **CC0 1.0** (domínio público) | ✅ Sim |
| **[IBGE — API de Localidades](https://servicodados.ibge.gov.br/api/docs/localidades)** | Capitais e países da Forca (`memoryIbgeForcaDataSource.ts`, Spec 030) e regiões dos estados no Quiz | Dados abertos do Governo Federal | ✅ Sim |
| **Curadoria PG PLAY** | Dicas da Forca e do Quem Sou Eu?, frases da Mímica, enunciados e explicações do Quiz | Autoria própria do projeto | ✅ Sim |
| **[Wikipédia em português](https://pt.wikipedia.org/)** | Resumo do artigo de cada item, usado como **matéria-prima** para escrever as dicas | **CC BY-SA 4.0** | ❌ **Não** — fica só em `scripts/curadoria/cache/wikipedia-resumos.json` |

### Por que o texto da Wikipédia não vai para o app
O texto da Wikipédia exige **atribuição por item** e **compartilhamento pela mesma licença**. Para manter o app livre dessas obrigações, as dicas são **reescritas** pela curadoria. O script aborta se alguma dica repetir **6 ou mais palavras seguidas** do resumo da Wikipédia. Fatos (capitais, datas, símbolos) não são protegidos por direito autoral.

---

## 2. Arquivos envolvidos

```text
scripts/
├─ curadoria/
│  ├─ pacotes-wikidata.mjs            # Curadoria: itens por título da pt.wikipedia, dicas, frases da Mímica, Quiz, BLOCKLIST
│  ├─ pacotes-wikidata-ampliacao.mjs  # Rodada 2: ~50 por categoria, novas categorias e grupos dos animais
│  ├─ niveis.mjs                      # Nível de dificuldade (Forca e Quiz) — Spec 042
│  └─ cache/
│     ├─ wikidata-entidades.json      # Títulos → QIDs, rótulos e propriedades usadas (CC0)
│     ├─ wikipedia-resumos.json       # Resumos da Wikipédia (só curadoria, CC BY-SA 4.0)
│     └─ ibge-estados.json            # Estados e regiões (IBGE)
├─ importar-pacotes-wikidata.mjs      # Gerador + validação estrita (Spec 041)
└─ importar-pacotes-ibge.mjs          # Gerador das localidades da Forca (Spec 030)

src/infra/datasources/
├─ memoryOpenContentDataSource.ts     # GERADO — Forca, Mímica, Desenho, Quem Sou Eu? e Quiz
└─ memoryIbgeForcaDataSource.ts       # GERADO — capitais e países da Forca
```

---

## 3. Como regenerar

```bash
# Gera a partir do cache versionado (sem rede, idempotente)
node scripts/importar-pacotes-wikidata.mjs

# Baixa só o que falta no cache (itens novos da curadoria)
node scripts/importar-pacotes-wikidata.mjs --atualizar-cache

# Baixa tudo de novo (Wikidata, resumos da Wikipédia e IBGE)
node scripts/importar-pacotes-wikidata.mjs --atualizar-cache --tudo
```

Para **adicionar um item**, inclua uma entrada em `scripts/curadoria/pacotes-wikidata.mjs` (título do artigo na pt.wikipedia + dica autoral + jogos/categorias), rode com `--atualizar-cache` e depois `npm run check`.

### Validações que abortam a geração (nada é gravado)
- título inexistente, de desambiguação ou sem item no Wikidata; item sem rótulo em português;
- ids ou palavras repetidos no mesmo jogo;
- Forca: caracteres fora de `A–Z`, acentos, espaço e hífen, ou mais de 20 letras;
- dica com mais de 60 caracteres, que **revela a resposta** (palavra inteira ou vocábulo com 3 ou mais letras) ou que **copia** a Wikipédia;
- termos da `BLOCKLIST` (público familiar);
- Mímica com mais de 4 palavras ou com dígitos (critério “encenável só com o corpo”);
- Quiz sem 4 alternativas distintas;
- ano de evento diferente do Wikidata (`P580`/`P585`);
- “Personagens Históricos” sem data de óbito ou falecidos a partir de 1976;
- rótulo do Wikidata diferente do título do artigo sem `palavra` confirmada na curadoria (evita nomes científicos);
- menos de 45 itens em qualquer categoria-alvo.

### Prioridade na mescla
No app, `MemoryGameCatalogDataSource` e `MemoryQuemSouEuDataSource` mesclam o conteúdo na ordem **manual → IBGE → Wikidata**, descartando repetições (sem diferenciar acento e caixa).
