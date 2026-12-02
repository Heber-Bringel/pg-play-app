/**
 * Importa os pacotes não-bíblicos do PG PLAY a partir do Wikidata (CC0) e do IBGE (Spec 041 — RF28, Issue #112).
 *
 * Uso:
 *   node scripts/importar-pacotes-wikidata.mjs                    # gera a partir do cache (sem rede)
 *   node scripts/importar-pacotes-wikidata.mjs --atualizar-cache  # baixa só o que falta no cache (incremental)
 *   node scripts/importar-pacotes-wikidata.mjs --atualizar-cache --tudo  # baixa tudo de novo
 *
 * Fluxo: curadoria (scripts/curadoria/pacotes-wikidata.mjs) → cache (scripts/curadoria/cache/*.json)
 *        → validação estrita em memória → src/infra/datasources/memoryOpenContentDataSource.ts
 *
 * Os resumos da Wikipédia (CC BY-SA 4.0) ficam SOMENTE no cache de curadoria: servem para conferir
 * que as dicas publicadas são autorais (nenhum trecho de ≥ 6 palavras copiado). Nada da Wikipédia vai para o app.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  BLOCKLIST,
  CONCEITOS as CONCEITOS_BASE,
  DE_PAIS,
  NOME_IDIOMA,
  MIMICA as MIMICA_BASE,
  QUIZ as QUIZ_BASE,
} from './curadoria/pacotes-wikidata.mjs';
import {
  CLASSE_ANIMAL,
  CONCEITOS_AMPLIACAO,
  MIMICA_AMPLIACAO,
  QUIZ_AMPLIACAO,
} from './curadoria/pacotes-wikidata-ampliacao.mjs';
import { NIVEL_FORCA, NIVEL_QUIZ } from './curadoria/niveis.mjs';

const NIVEIS = ['facil', 'medio', 'dificil'];
const MIN_ITENS_POR_NIVEL = 15;

/** Nível de um item (Spec 042): listas `facil`/`medio`/`dificil` da curadoria; senão o padrão. */
function nivelDe(tabela, chaveItem, padrao = 'medio') {
  for (const nivel of NIVEIS) {
    if ((tabela[nivel] ?? []).includes(chaveItem)) return nivel;
  }
  return padrao;
}

const CONCEITOS = [...CONCEITOS_BASE, ...CONCEITOS_AMPLIACAO];
const MIMICA = Object.fromEntries(
  [...new Set([...Object.keys(MIMICA_BASE), ...Object.keys(MIMICA_AMPLIACAO)])].map((categoria) => [
    categoria,
    [...(MIMICA_BASE[categoria] ?? []), ...(MIMICA_AMPLIACAO[categoria] ?? [])],
  ])
);
const QUIZ = {
  ...QUIZ_BASE,
  livros: [...QUIZ_BASE.livros, ...QUIZ_AMPLIACAO.livros],
  elementos: [...QUIZ_BASE.elementos, ...QUIZ_AMPLIACAO.elementos],
  eventos: [...QUIZ_BASE.eventos, ...QUIZ_AMPLIACAO.eventos],
  obras: [...QUIZ_BASE.obras, ...QUIZ_AMPLIACAO.obras],
};
const GRUPOS_ANIMAIS = ['Mamífero', 'Ave', 'Réptil', 'Peixe', 'Anfíbio', 'Inseto', 'Molusco', 'Crustáceo', 'Aracnídeo'];

const ROOT = process.cwd();
const CACHE_DIR = path.join(ROOT, 'scripts', 'curadoria', 'cache');
const CACHE_WIKIDATA = path.join(CACHE_DIR, 'wikidata-entidades.json');
const CACHE_RESUMOS = path.join(CACHE_DIR, 'wikipedia-resumos.json');
const CACHE_IBGE = path.join(CACHE_DIR, 'ibge-estados.json');
const OUTPUT_FILE = path.join(ROOT, 'src', 'infra', 'datasources', 'memoryOpenContentDataSource.ts');

const USER_AGENT = 'pg-play-curadoria/1.0 (script educacional de curadoria offline)';
const FETCH_TIMEOUT_MS = 30000;
const LOTE = 50;

const FORCA_REGEX = /^[A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ -]+$/;
const MIN_ITENS_POR_CATEGORIA = 45;
const MAX_DICA = 60;
const MAX_PALAVRAS_MIMICA = 4;
const MIN_PALAVRAS_COPIA = 6;
const ANO_LIMITE_OBITO = 1976;
const CONECTIVOS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'com', 'em', 'na', 'no', 'para', 'ou']);

const ALVOS = {
  forca: [
    'Animais', 'Frutas e Comidas', 'Profissões', 'Esportes', 'Objetos', 'Instrumentos Musicais', 'Corpo Humano',
    'Natureza',
  ],
  mimica: ['Animais', 'Profissões', 'Esportes', 'Ações do Dia a Dia', 'Objetos', 'Comidas', 'Brincadeiras'],
  desenho: ['Animais', 'Objetos', 'Comidas', 'Lugares e Natureza', 'Transportes'],
  qse: ['Animais', 'Profissões', 'Comidas', 'Objetos do Dia a Dia', 'Lugares do Mundo', 'Personagens Históricos'],
  quiz: ['Geografia', 'História', 'Ciência', 'Conhecimentos Gerais', 'Natureza e Animais'],
};

const REGIOES = ['Norte', 'Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste'];
const ORDINAIS = ['primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo'];
const LETRAS = ['A', 'B', 'C', 'D'];

// ─────────────────────────────────────────────────────────────────────────────
// Utilidades
// ─────────────────────────────────────────────────────────────────────────────

const erros = [];
function falha(msg) {
  erros.push(msg);
}

function semAcento(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function chave(texto) {
  return semAcento(texto).toUpperCase().replace(/\s+/g, ' ').trim();
}

function vocabulos(texto) {
  return chave(texto).split(/[^A-Z0-9]+/).filter(Boolean);
}

function maiusculaInicial(palavra) {
  return palavra.charAt(0).toLocaleUpperCase('pt-BR') + palavra.slice(1);
}

function tituloPtBr(texto) {
  return texto
    .split(' ')
    .map((parte, indice) => {
      if (indice > 0 && CONECTIVOS.has(parte.toLocaleLowerCase('pt-BR'))) {
        return parte.toLocaleLowerCase('pt-BR');
      }
      return parte.split('-').map(maiusculaInicial).join('-');
    })
    .join(' ');
}

/** Vazamento: a resposta inteira ou qualquer vocábulo dela com ≥ 3 letras aparece na dica. */
function vaza(resposta, dica) {
  const tokensDica = new Set(vocabulos(dica));
  const tokensResposta = vocabulos(resposta).filter((t) => t.length >= 3);
  if (chave(dica).includes(chave(resposta))) return true;
  return tokensResposta.some((t) => tokensDica.has(t));
}

function bloqueado(texto) {
  const tokens = new Set(vocabulos(texto));
  return BLOCKLIST.find((termo) => tokens.has(termo));
}

/** Verdadeiro se a dica repete ≥ MIN_PALAVRAS_COPIA palavras seguidas do resumo. */
function copiaDoResumo(dica, resumo) {
  if (!resumo) return false;
  const d = vocabulos(dica);
  const r = ` ${vocabulos(resumo).join(' ')} `;
  for (let i = 0; i + MIN_PALAVRAS_COPIA <= d.length; i += 1) {
    if (r.includes(` ${d.slice(i, i + MIN_PALAVRAS_COPIA).join(' ')} `)) return true;
  }
  return false;
}

/** PRNG determinístico (mulberry32) semeado por texto — garante idempotência. */
function rngDe(semente) {
  let h = 1779033703 ^ semente.length;
  for (let i = 0; i < semente.length; i += 1) {
    h = Math.imul(h ^ semente.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar(lista, rng) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function slug(texto) {
  return semAcento(texto).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function lerJson(arquivo) {
  if (!fs.existsSync(arquivo)) return null;
  return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
}

function gravarJson(arquivo, dados) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, `${JSON.stringify(dados, null, 2)}\n`, 'utf8');
}

function lotes(lista, tamanho) {
  const saida = [];
  for (let i = 0; i < lista.length; i += tamanho) saida.push(lista.slice(i, i + tamanho));
  return saida;
}

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PAUSA_ENTRE_REQUISICOES_MS = 1500;
const TENTATIVAS = 5;

async function baixarJson(url) {
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa += 1) {
    await esperar(PAUSA_ENTRE_REQUISICOES_MS);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const resposta = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: controller.signal,
      });
      if ((resposta.status === 429 || resposta.status >= 500) && tentativa < TENTATIVAS) {
        const retryAfter = Number(resposta.headers.get('retry-after')) || 10 * tentativa;
        console.warn(`   ⏳ HTTP ${resposta.status}; nova tentativa em ${retryAfter}s...`);
        await esperar(retryAfter * 1000);
        continue;
      }
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url.slice(0, 120)}...`);
      return await resposta.json();
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Sem resposta após ${TENTATIVAS} tentativas: ${url.slice(0, 120)}...`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Coleta (somente com --atualizar-cache)
// ─────────────────────────────────────────────────────────────────────────────

function titulosCurados() {
  const titulos = new Set();
  for (const c of CONCEITOS) titulos.add(c.wiki);
  for (const pais of [...QUIZ.capitais, ...QUIZ.moedas, ...QUIZ.idiomas]) titulos.add(pais);
  for (const t of [...QUIZ.livros, ...QUIZ.elementos, ...QUIZ.planetas, ...QUIZ.obras]) titulos.add(t);
  for (const e of QUIZ.eventos) titulos.add(e.wiki);
  return [...titulos].sort();
}

function resumirClaims(claims) {
  const PROPS = ['P30', 'P36', 'P37', 'P38', 'P50', 'P170', 'P246', 'P570', 'P580', 'P585'];
  const saida = {};
  for (const prop of PROPS) {
    const lista = (claims?.[prop] ?? [])
      .filter((c) => c.rank !== 'deprecated' && c.mainsnak?.snaktype === 'value')
      .map((c) => {
        const v = c.mainsnak.datavalue.value;
        const valor = typeof v === 'string' ? v : v.id ?? v.time ?? null;
        return { valor, preferido: c.rank === 'preferred', encerrado: Boolean(c.qualifiers?.P582) };
      })
      .filter((c) => c.valor !== null);
    if (lista.length > 0) saida[prop] = lista;
  }
  return saida;
}

function rotuloPt(entidade) {
  return (
    entidade.labels?.['pt-br']?.value ?? entidade.labels?.pt?.value ?? entidade.labels?.mul?.value ?? null
  );
}

async function atualizarCache({ tudo }) {
  // Incremental por padrão: reaproveita o cache e baixa só o que falta (o Wikidata limita requisições).
  const anterior = tudo ? null : lerJson(CACHE_WIKIDATA);
  const resumosAnteriores = tudo ? null : lerJson(CACHE_RESUMOS);
  const ibgeAnterior = tudo ? null : lerJson(CACHE_IBGE);
  const curados = titulosCurados();
  const titulos = curados.filter((t) => !anterior || !(t in anterior.titulos));
  console.log(`🔎 Resolvendo ${titulos.length} títulos novos da pt.wikipedia (de ${curados.length})...`);

  const curadosSet = new Set(curados);
  const manter = (obj) => Object.fromEntries(Object.entries(obj ?? {}).filter(([t]) => curadosSet.has(t)));
  const qidPorTitulo = manter(anterior?.titulos);
  const tituloFinal = manter(anterior?.titulosResolvidos);
  for (const lote of lotes(titulos, LOTE)) {
    const url =
      'https://pt.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1' +
      `&prop=pageprops&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(lote.join('|'))}`;
    const dados = await baixarJson(url);
    const mapa = new Map(lote.map((t) => [t, t]));
    for (const n of dados.query.normalized ?? []) mapa.set(n.from, n.to);
    const redirecionos = new Map((dados.query.redirects ?? []).map((r) => [r.from, r.to]));
    const paginas = new Map(dados.query.pages.map((p) => [p.title, p]));
    for (const original of lote) {
      let titulo = mapa.get(original);
      titulo = redirecionos.get(titulo) ?? titulo;
      const pagina = paginas.get(titulo);
      if (!pagina || pagina.missing) {
        qidPorTitulo[original] = null;
        continue;
      }
      if (pagina.pageprops?.disambiguation !== undefined) {
        qidPorTitulo[original] = 'DESAMBIGUACAO';
        continue;
      }
      qidPorTitulo[original] = pagina.pageprops?.wikibase_item ?? null;
      tituloFinal[original] = titulo;
    }
  }

  const entidades = { ...(anterior?.entidades ?? {}) };
  const todosQids = [...new Set(Object.values(qidPorTitulo).filter((q) => q && q.startsWith('Q')))].sort();
  const qids = todosQids.filter((q) => !entidades[q]?.completo);
  console.log(`📦 Baixando ${qids.length} entidades novas do Wikidata...`);
  const referenciados = new Set();
  for (const q of todosQids) {
    for (const prop of ['P30', 'P36', 'P37', 'P38', 'P50', 'P170']) {
      for (const c of entidades[q]?.claims?.[prop] ?? []) referenciados.add(c.valor);
    }
  }
  for (const lote of lotes(qids, LOTE)) {
    const url =
      'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|claims' +
      `&languages=pt-br|pt|mul&ids=${lote.join('|')}`;
    const dados = await baixarJson(url);
    for (const [qid, ent] of Object.entries(dados.entities)) {
      const claims = resumirClaims(ent.claims);
      entidades[qid] = { rotulo: rotuloPt(ent), claims, completo: true };
      for (const prop of ['P30', 'P36', 'P37', 'P38', 'P50', 'P170']) {
        for (const c of claims[prop] ?? []) referenciados.add(c.valor);
      }
    }
  }

  const faltantes = [...referenciados].filter((q) => !entidades[q]).sort();
  console.log(`🏷️  Baixando rótulos de ${faltantes.length} entidades referenciadas...`);
  for (const lote of lotes(faltantes, LOTE)) {
    const url =
      'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels' +
      `&languages=pt-br|pt|mul&ids=${lote.join('|')}`;
    const dados = await baixarJson(url);
    for (const [qid, ent] of Object.entries(dados.entities)) {
      entidades[qid] = { ...entidades[qid], rotulo: rotuloPt(ent), claims: entidades[qid]?.claims ?? {} };
    }
  }

  console.log('📖 Baixando resumos da pt.wikipedia (apoio à curadoria)...');
  const resumos = { ...(resumosAnteriores?.resumos ?? {}) };
  const titulosConceitos = CONCEITOS.map((c) => tituloFinal[c.wiki]).filter((t) => t && !(t in resumos));
  for (const lote of lotes([...new Set(titulosConceitos)].sort(), 20)) {
    const url =
      'https://pt.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=extracts' +
      `&exintro=1&explaintext=1&exlimit=20&titles=${encodeURIComponent(lote.join('|'))}`;
    const dados = await baixarJson(url);
    for (const p of dados.query.pages) {
      if (p.extract) resumos[p.title] = p.extract.split('\n')[0];
    }
  }

  let ibge = ibgeAnterior?.estados;
  if (!ibge) {
    console.log('🇧🇷 Baixando estados do IBGE...');
    const estados = await baixarJson('https://servicodados.ibge.gov.br/api/v1/localidades/estados');
    ibge = Object.fromEntries(
      estados
        .map((e) => [e.id, { nome: e.nome, regiao: e.regiao.nome }])
        .sort((a, b) => a[0] - b[0])
    );
  }

  gravarJson(CACHE_WIKIDATA, {
    fonte: 'Wikidata (CC0 1.0) — https://www.wikidata.org',
    titulos: Object.fromEntries(Object.entries(qidPorTitulo).sort()),
    titulosResolvidos: Object.fromEntries(Object.entries(tituloFinal).sort()),
    entidades: Object.fromEntries(Object.entries(entidades).sort()),
  });
  gravarJson(CACHE_RESUMOS, {
    fonte: 'Wikipédia em português (CC BY-SA 4.0) — usado apenas para curadoria; NÃO é distribuído no app',
    resumos: Object.fromEntries(Object.entries(resumos).sort()),
  });
  gravarJson(CACHE_IBGE, {
    fonte: 'IBGE — API de Localidades (https://servicodados.ibge.gov.br/api/docs/localidades)',
    estados: ibge,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Geração a partir do cache
// ─────────────────────────────────────────────────────────────────────────────

function carregarCache() {
  const wikidata = lerJson(CACHE_WIKIDATA);
  const resumos = lerJson(CACHE_RESUMOS);
  const ibge = lerJson(CACHE_IBGE);
  if (!wikidata || !resumos || !ibge) {
    console.error('❌ Cache ausente. Rode: node scripts/importar-pacotes-wikidata.mjs --atualizar-cache');
    process.exit(1);
  }
  return { wikidata, resumos: resumos.resumos, ibge: ibge.estados };
}

function criarAcesso({ wikidata }) {
  function qid(titulo) {
    const q = wikidata.titulos[titulo];
    if (q === undefined) falha(`Título "${titulo}" não está no cache (rode --atualizar-cache).`);
    else if (q === null) falha(`Título "${titulo}" não existe na pt.wikipedia ou não tem item no Wikidata.`);
    else if (q === 'DESAMBIGUACAO') falha(`Título "${titulo}" é página de desambiguação.`);
    return q && q.startsWith('Q') ? q : null;
  }
  function rotulo(q) {
    return q ? wikidata.entidades[q]?.rotulo ?? null : null;
  }
  /** Valores atuais de uma propriedade: preferidos, senão normais não encerrados. */
  function valores(q, prop) {
    const lista = wikidata.entidades[q]?.claims?.[prop] ?? [];
    const preferidos = lista.filter((c) => c.preferido);
    const base = preferidos.length > 0 ? preferidos : lista.filter((c) => !c.encerrado);
    return [...new Set(base.map((c) => c.valor))];
  }
  function unico(q, prop, contexto) {
    const v = valores(q, prop);
    if (v.length !== 1) {
      falha(`${contexto}: esperado 1 valor em ${prop} (${q}), encontrado ${v.length}.`);
      return null;
    }
    return v[0];
  }
  function ano(valorTempo) {
    const m = /^([+-]\d+)-/.exec(valorTempo ?? '');
    return m ? Number(m[1]) : null;
  }
  return { qid, rotulo, valores, unico, ano, tituloFinal: (t) => wikidata.titulosResolvidos[t] };
}

function gerarConceitos(cache, acesso) {
  const forca = [];
  const desenho = [];
  const qse = [];

  for (const c of CONCEITOS) {
    const q = acesso.qid(c.wiki);
    if (!q) continue;
    const rotulo = acesso.rotulo(q);
    if (!rotulo && !c.palavra) {
      falha(`${c.wiki} (${q}) não tem rótulo em português no Wikidata — informe "palavra".`);
      continue;
    }
    const tituloSemParenteses = c.wiki.replace(/\s*\(.*\)$/, '');
    if (!c.palavra && rotulo && chave(rotulo) !== chave(tituloSemParenteses)) {
      falha(`${c.wiki} (${q}): rótulo do Wikidata "${rotulo}" difere do título — confirme com "palavra".`);
    }
    const base = c.palavra ?? rotulo;
    const resumo = cache.resumos[acesso.tituloFinal(c.wiki)];

    if (c.dica) {
      if (c.dica.length > MAX_DICA) falha(`Dica de "${base}" tem ${c.dica.length} caracteres (máx. ${MAX_DICA}).`);
      if (copiaDoResumo(c.dica, resumo)) falha(`Dica de "${base}" copia ≥ ${MIN_PALAVRAS_COPIA} palavras da Wikipédia.`);
    }

    if (c.forca) {
      const word = base.toLocaleUpperCase('pt-BR');
      if (!c.dica) falha(`"${base}" está na Forca sem dica.`);
      forca.push({
        id: `forca-wd-${q}`,
        word,
        hint: c.dica ?? '',
        category: c.forca,
        difficulty: nivelDe(NIVEL_FORCA, c.wiki),
      });
    }
    if (c.desenho) {
      desenho.push({ id: `desenho-wd-${q}`, word: tituloPtBr(base), category: c.desenho, points: 20 });
    }
    if (c.qse) {
      if (c.qse === 'Personagens Históricos') {
        const obito = acesso.ano(acesso.valores(q, 'P570')[0]);
        if (obito === null) falha(`${base} (${q}) sem data de óbito (P570) no Wikidata.`);
        else if (obito >= ANO_LIMITE_OBITO) falha(`${base} faleceu em ${obito} (limite: antes de ${ANO_LIMITE_OBITO}).`);
      }
      const name =
        c.qse === 'Personagens Históricos' || c.qse === 'Lugares do Mundo'
          ? maiusculaInicial(base)
          : tituloPtBr(base);
      const card = { id: `qse-wd-${q}`, name, pack: c.qse };
      if (c.dica) card.hint = `${c.dica}.`;
      qse.push(card);
    }
  }
  return { forca, desenho, qse };
}

function gerarMimica() {
  const cartas = [];
  for (const [categoria, frases] of Object.entries(MIMICA)) {
    for (const frase of frases) {
      cartas.push({ id: `mimica-pg-${slug(frase)}`, word: frase, category: categoria, points: 20 });
    }
  }
  return cartas;
}

function montarPergunta({ id, question, correta, distratores, explanation, category, difficulty }) {
  const rng = rngDe(id);
  const errados = [...new Set(distratores.filter((d) => chave(d) !== chave(correta)))];
  if (errados.length < 3) {
    falha(`Pergunta ${id}: só ${errados.length} distratores distintos.`);
    return null;
  }
  const escolhidos = embaralhar(errados, rng).slice(0, 3);
  const posicao = Math.floor(rng() * 4);
  const textos = [...escolhidos];
  textos.splice(posicao, 0, correta);
  return {
    id,
    question,
    options: textos.map((text, i) => ({ key: LETRAS[i], text })),
    correctKey: LETRAS[posicao],
    explanation,
    category,
    difficulty,
  };
}

function gerarQuiz(cache, acesso) {
  const perguntas = [];
  const add = (p) => p && perguntas.push(p);

  // Geografia — capitais (P36) com distratores do mesmo continente (P30)
  const capitais = QUIZ.capitais
    .map((pais) => {
      const q = acesso.qid(pais);
      const cap = q ? acesso.unico(q, 'P36', `Capital de ${pais}`) : null;
      return { pais, q, capital: acesso.rotulo(cap), continente: q ? acesso.valores(q, 'P30')[0] : null };
    })
    .filter((c) => c.q && c.capital);
  for (const c of capitais) {
    const mesmos = capitais.filter((o) => o !== c && o.continente === c.continente).map((o) => o.capital);
    const outros = capitais.filter((o) => o !== c && o.continente !== c.continente).map((o) => o.capital);
    const id = `quiz-wd-capital-${c.q}`;
    const rng = rngDe(`${id}-pool`);
    const pool = [...embaralhar(mesmos, rng), ...embaralhar(outros, rng)].slice(0, 3);
    add(
      montarPergunta({
        id,
        question: `Qual é a capital ${DE_PAIS[c.pais]}?`,
        correta: c.capital,
        distratores: pool,
        explanation: `A capital ${DE_PAIS[c.pais]} é ${c.capital}.`,
        category: 'Geografia',
        difficulty: nivelDe(NIVEL_QUIZ.capitais, c.pais),
      })
    );
  }

  // Geografia — regiões do Brasil (IBGE)
  for (const [uf, de] of Object.entries(QUIZ.regioesUf)) {
    const estado = cache.ibge[uf];
    if (!estado) {
      falha(`UF ${uf} ausente no cache do IBGE.`);
      continue;
    }
    add(
      montarPergunta({
        id: `quiz-ibge-regiao-${uf}`,
        question: `Em qual região do Brasil fica o estado ${de}?`,
        correta: estado.regiao,
        distratores: REGIOES,
        explanation: `O estado ${de} fica na região ${estado.regiao}.`,
        category: 'Geografia',
        difficulty: nivelDe(NIVEL_QUIZ.regioesUf, uf),
      })
    );
  }

  // Conhecimentos Gerais — moedas (P38), idiomas (P37), livros (P50)
  const fatoPorPais = (lista, prop, filtro = () => true) =>
    lista
      .map((pais) => {
        const q = acesso.qid(pais);
        if (!q) return null;
        const vals = acesso.valores(q, prop).filter((v) => filtro(acesso.rotulo(v) ?? ''));
        if (vals.length !== 1) {
          falha(`${pais}: esperado 1 valor atual em ${prop}, encontrado ${vals.length}.`);
          return null;
        }
        const rotulo = acesso.rotulo(vals[0]) ?? '';
        return { pais, q, valor: NOME_IDIOMA[rotulo.toLocaleLowerCase('pt-BR')] ?? maiusculaInicial(rotulo) };
      })
      .filter(Boolean);

  const moedas = fatoPorPais(QUIZ.moedas, 'P38');
  for (const m of moedas) {
    add(
      montarPergunta({
        id: `quiz-wd-moeda-${m.q}`,
        question: `Qual é a moeda oficial ${DE_PAIS[m.pais]}?`,
        correta: m.valor,
        distratores: moedas.map((o) => o.valor),
        explanation: `${m.valor} é a moeda oficial ${DE_PAIS[m.pais]}.`,
        category: 'Conhecimentos Gerais',
        difficulty: nivelDe(NIVEL_QUIZ.moedas, m.pais),
      })
    );
  }

  const idiomas = fatoPorPais(QUIZ.idiomas, 'P37', (r) => !/sinais/i.test(r));
  for (const m of idiomas) {
    add(
      montarPergunta({
        id: `quiz-wd-idioma-${m.q}`,
        question: `Qual é o idioma oficial ${DE_PAIS[m.pais]}?`,
        correta: m.valor,
        distratores: idiomas.map((o) => o.valor),
        explanation: `${m.valor} é o idioma oficial ${DE_PAIS[m.pais]}.`,
        category: 'Conhecimentos Gerais',
        difficulty: nivelDe(NIVEL_QUIZ.idiomas, m.pais),
      })
    );
  }

  const autoria = (lista, prop, verbo, categoria, prefixo, niveis) => {
    const itens = lista
      .map((titulo) => {
        const q = acesso.qid(titulo);
        const autor = q ? acesso.unico(q, prop, titulo) : null;
        return { titulo, q, obra: acesso.rotulo(q), autor: acesso.rotulo(autor) };
      })
      .filter((i) => i.q && i.obra && i.autor);
    for (const i of itens) {
      add(
        montarPergunta({
          id: `quiz-wd-${prefixo}-${i.q}`,
          question: `Quem ${verbo} “${i.obra}”?`,
          correta: i.autor,
          distratores: itens.map((o) => o.autor),
          explanation: `“${i.obra}” é obra de ${i.autor}.`,
          category: categoria,
          difficulty: nivelDe(niveis, i.titulo),
        })
      );
    }
  };
  autoria(QUIZ.livros, 'P50', 'escreveu', 'Conhecimentos Gerais', 'livro', NIVEL_QUIZ.livros);

  // Ciência — símbolos químicos (P246) e ordem dos planetas
  const elementos = QUIZ.elementos
    .map((t) => {
      const q = acesso.qid(t);
      return { t, q, nome: acesso.rotulo(q), simbolo: q ? acesso.unico(q, 'P246', t) : null };
    })
    .filter((e) => e.q && e.nome && e.simbolo);
  for (const e of elementos) {
    add(
      montarPergunta({
        id: `quiz-wd-simbolo-${e.q}`,
        question: `Qual é o símbolo químico do elemento ${e.nome}?`,
        correta: e.simbolo,
        distratores: elementos.map((o) => o.simbolo),
        explanation: `O símbolo químico do elemento ${e.nome} é ${e.simbolo}.`,
        category: 'Ciência',
        difficulty: nivelDe(NIVEL_QUIZ.elementos, e.t),
      })
    );
  }
  const planetas = QUIZ.planetas.map((t) => {
    const q = acesso.qid(t);
    return { t, q, nome: maiusculaInicial(acesso.rotulo(q) ?? '') };
  });
  planetas.forEach((p, i) => {
    if (!p.q || !p.nome) return;
    add(
      montarPergunta({
        id: `quiz-wd-planeta-${p.q}`,
        question: `Qual é o ${ORDINAIS[i]} planeta a partir do Sol?`,
        correta: p.nome,
        distratores: planetas.map((o) => o.nome),
        explanation: `${p.nome} é o ${ORDINAIS[i]} planeta a partir do Sol.`,
        category: 'Ciência',
        difficulty: nivelDe(NIVEL_QUIZ.planetas, p.t),
      })
    );
  });

  // História — anos de eventos (conferidos com P585/P580 quando existirem) e autoria de pinturas (P170)
  for (const e of QUIZ.eventos) {
    const q = acesso.qid(e.wiki);
    if (!q) continue;
    const anoWikidata = acesso.ano(
      e.conferir
        ? acesso.valores(q, e.conferir)[0]
        : acesso.valores(q, 'P580')[0] ?? acesso.valores(q, 'P585')[0]
    );
    if (anoWikidata !== null && anoWikidata !== e.ano) {
      falha(`Evento "${e.wiki}": curadoria diz ${e.ano}, Wikidata diz ${anoWikidata}.`);
    }
    const rng = rngDe(`quiz-ano-${q}`);
    const deslocamentos = embaralhar([-50, -30, -20, -10, -5, 5, 10, 20, 30, 50], rng);
    const anos = deslocamentos.map((d) => e.ano + d).filter((a) => a <= 2025).map(String);
    add(
      montarPergunta({
        id: `quiz-wd-ano-${q}`,
        question: e.pergunta,
        correta: String(e.ano),
        distratores: anos,
        explanation: `${maiusculaInicial(acesso.rotulo(q) ?? e.wiki)}: ${e.ano}.`,
        category: 'História',
        difficulty: nivelDe(NIVEL_QUIZ.eventos, e.wiki),
      })
    );
  }
  autoria(QUIZ.obras, 'P170', 'pintou', 'História', 'obra', NIVEL_QUIZ.obras);

  // Natureza e Animais — grupo biológico de cada animal (curadoria) com nome do Wikidata/curadoria
  for (const [titulo, grupo] of Object.entries(CLASSE_ANIMAL)) {
    if (!GRUPOS_ANIMAIS.includes(grupo)) falha(`CLASSE_ANIMAL: grupo inválido "${grupo}" em ${titulo}.`);
    const conceito = CONCEITOS.find((c) => c.wiki === titulo);
    if (!conceito) {
      falha(`CLASSE_ANIMAL: "${titulo}" não está nos conceitos.`);
      continue;
    }
    const q = acesso.qid(titulo);
    if (!q) continue;
    const nome = tituloPtBr(conceito.palavra ?? acesso.rotulo(q) ?? titulo);
    add(
      montarPergunta({
        id: `quiz-wd-grupo-${q}`,
        question: `A que grupo de animais pertence: ${nome}?`,
        correta: grupo,
        distratores: GRUPOS_ANIMAIS,
        explanation: `${nome} é do grupo ${grupo.toLowerCase()}.`,
        category: 'Natureza e Animais',
        difficulty: nivelDe(NIVEL_QUIZ.grupos, titulo, 'facil'),
      })
    );
  }

  return perguntas;
}

// ─────────────────────────────────────────────────────────────────────────────
// Validação estrita (RF-02)
// ─────────────────────────────────────────────────────────────────────────────

function validar({ forca, mimica, desenho, qse, quiz }) {
  const ids = new Set();
  for (const item of [...forca, ...mimica, ...desenho, ...qse, ...quiz]) {
    if (ids.has(item.id)) falha(`id duplicado: ${item.id}`);
    ids.add(item.id);
  }

  const unicos = (lista, campo, jogo) => {
    const vistos = new Map();
    for (const item of lista) {
      const k = chave(item[campo]);
      if (vistos.has(k)) falha(`${jogo}: "${item[campo]}" repetido (${vistos.get(k)} e ${item.id}).`);
      vistos.set(k, item.id);
    }
  };
  unicos(forca, 'word', 'Forca');
  unicos(mimica, 'word', 'Mímica');
  unicos(desenho, 'word', 'Desenho');
  unicos(qse, 'name', 'Quem Sou Eu?');
  unicos(quiz, 'question', 'Quiz');

  for (const p of forca) {
    if (!FORCA_REGEX.test(p.word)) falha(`Forca: "${p.word}" tem caractere inválido.`);
    if (p.word.replace(/[ -]/g, '').length < 2 || p.word.length > 20) falha(`Forca: "${p.word}" fora de 2–20 caracteres.`);
    if (vaza(p.word, p.hint)) falha(`Forca: dica de "${p.word}" vaza a resposta: "${p.hint}".`);
  }
  for (const c of qse) {
    if (c.hint && vaza(c.name, c.hint)) falha(`Quem Sou Eu?: dica de "${c.name}" vaza a resposta: "${c.hint}".`);
  }
  for (const m of mimica) {
    if (m.word.split(' ').length > MAX_PALAVRAS_MIMICA) falha(`Mímica: "${m.word}" tem mais de ${MAX_PALAVRAS_MIMICA} palavras.`);
    if (/\d/.test(m.word)) falha(`Mímica: "${m.word}" contém dígitos.`);
  }
  for (const q of quiz) {
    const textos = q.options.map((o) => chave(o.text));
    if (q.options.length !== 4 || new Set(textos).size !== 4) falha(`Quiz ${q.id}: alternativas não são 4 distintas.`);
    if (!q.options.some((o) => o.key === q.correctKey)) falha(`Quiz ${q.id}: correctKey inexistente.`);
  }

  const textos = [
    ...forca.flatMap((p) => [p.word, p.hint]),
    ...mimica.map((m) => m.word),
    ...desenho.map((d) => d.word),
    ...qse.flatMap((c) => [c.name, c.hint ?? '']),
    ...quiz.flatMap((q) => [q.question, q.explanation, ...q.options.map((o) => o.text)]),
  ];
  for (const t of textos) {
    const termo = bloqueado(t);
    if (termo) falha(`Termo bloqueado "${termo}" em: "${t}".`);
  }

  const contar = (lista, campo, jogo, alvos) => {
    for (const alvo of alvos) {
      const n = lista.filter((i) => i[campo] === alvo).length;
      if (n < MIN_ITENS_POR_CATEGORIA) falha(`${jogo}/${alvo}: ${n} itens (mínimo ${MIN_ITENS_POR_CATEGORIA}).`);
    }
  };
  contar(forca, 'category', 'Forca', ALVOS.forca.filter((c) => c !== 'Países e Cidades'));
  contar(mimica, 'category', 'Mímica', ALVOS.mimica);
  contar(desenho, 'category', 'Desenho', ALVOS.desenho);
  contar(qse, 'pack', 'Quem Sou Eu?', ALVOS.qse);
  contar(quiz, 'category', 'Quiz', ALVOS.quiz);

  // Spec 042: todo item de Forca/Quiz com nível válido e ≥ MIN_ITENS_POR_NIVEL por nível
  for (const [jogo, lista] of [['Forca', forca], ['Quiz', quiz]]) {
    for (const item of lista) {
      if (!NIVEIS.includes(item.difficulty)) falha(`${jogo} ${item.id}: nível inválido "${item.difficulty}".`);
    }
    for (const nivel of NIVEIS) {
      const n = lista.filter((i) => i.difficulty === nivel).length;
      if (n < MIN_ITENS_POR_NIVEL) falha(`${jogo}/${nivel}: ${n} itens (mínimo ${MIN_ITENS_POR_NIVEL}).`);
    }
  }
  const titulosForca = new Set(CONCEITOS.filter((c) => c.forca).map((c) => c.wiki));
  for (const nivel of NIVEIS) {
    for (const t of NIVEL_FORCA[nivel] ?? []) {
      if (!titulosForca.has(t)) falha(`NIVEL_FORCA.${nivel}: "${t}" não é um conceito da Forca.`);
    }
  }
  const chavesQuiz = {
    capitais: QUIZ.capitais,
    regioesUf: Object.keys(QUIZ.regioesUf),
    moedas: QUIZ.moedas,
    idiomas: QUIZ.idiomas,
    livros: QUIZ.livros,
    elementos: QUIZ.elementos,
    planetas: QUIZ.planetas,
    eventos: QUIZ.eventos.map((e) => e.wiki),
    obras: QUIZ.obras,
    grupos: Object.keys(CLASSE_ANIMAL),
  };
  for (const [grupo, tabela] of Object.entries(NIVEL_QUIZ)) {
    const validas = new Set(chavesQuiz[grupo] ?? []);
    for (const nivel of NIVEIS) {
      for (const chaveItem of tabela[nivel] ?? []) {
        if (!validas.has(chaveItem)) falha(`NIVEL_QUIZ.${grupo}.${nivel}: "${chaveItem}" não existe na curadoria.`);
      }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Emissão determinística
// ─────────────────────────────────────────────────────────────────────────────

function str(texto) {
  return `'${texto.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function objetoEmLinha(obj) {
  const campos = Object.entries(obj).map(([k, v]) => `${k}: ${typeof v === 'number' ? v : str(v)}`);
  return `  { ${campos.join(', ')} },`;
}

function pergunta(q) {
  return [
    '  {',
    `    id: ${str(q.id)},`,
    `    question: ${str(q.question)},`,
    '    options: [',
    ...q.options.map((o) => `      { key: ${str(o.key)}, text: ${str(o.text)} },`),
    '    ],',
    `    correctKey: ${str(q.correctKey)},`,
    `    explanation: ${str(q.explanation)},`,
    `    category: ${str(q.category)},`,
    `    difficulty: ${str(q.difficulty)},`,
    '  },',
  ].join('\n');
}

function emitir({ forca, mimica, desenho, qse, quiz }) {
  const linhas = [
    '// ARQUIVO GERADO AUTOMATICAMENTE — NÃO EDITE MANUALMENTE.',
    '// Fonte: Wikidata (CC0 1.0 — https://www.wikidata.org) e IBGE — API de Localidades',
    '// (https://servicodados.ibge.gov.br/api/docs/localidades). Dicas, frases da Mímica e',
    '// enunciados do Quiz: curadoria PG PLAY (scripts/curadoria/pacotes-wikidata.mjs).',
    '// Gerado por: node scripts/importar-pacotes-wikidata.mjs',
    '',
    "import type { IOpenContentDataSource } from '@/model/datasources/iOpenContentDataSource';",
    'import type {',
    '  ForcaPuzzle,',
    '  MimicaCard,',
    '  QuizQuestion,',
    "} from '@/model/entities/arenaChallenge';",
    "import type { DesenhoCard } from '@/model/entities/drawingChallenge';",
    "import type { QuemSouEuCard } from '@/model/entities/quemSouEuCard';",
    "import { DataSourceError } from '@/model/errors';",
    '',
    'export const OPEN_FORCA_PUZZLES: readonly ForcaPuzzle[] = [',
    ...forca.map(objetoEmLinha),
    '];',
    '',
    'export const OPEN_MIMICA_CARDS: readonly MimicaCard[] = [',
    ...mimica.map(objetoEmLinha),
    '];',
    '',
    'export const OPEN_DESENHO_CARDS: readonly DesenhoCard[] = [',
    ...desenho.map(objetoEmLinha),
    '];',
    '',
    'export const OPEN_QUEM_SOU_EU_CARDS: readonly QuemSouEuCard[] = [',
    ...qse.map(objetoEmLinha),
    '];',
    '',
    'export const OPEN_QUIZ_QUESTIONS: readonly QuizQuestion[] = [',
    ...quiz.map(pergunta),
    '];',
    '',
    'export type OpenContentSnapshot = {',
    '  forcaPuzzles: readonly ForcaPuzzle[];',
    '  mimicaCards: readonly MimicaCard[];',
    '  desenhoCards: readonly DesenhoCard[];',
    '  quemSouEuCards: readonly QuemSouEuCard[];',
    '  quizQuestions: readonly QuizQuestion[];',
    '};',
    '',
    'export const OPEN_CONTENT: OpenContentSnapshot = {',
    '  forcaPuzzles: OPEN_FORCA_PUZZLES,',
    '  mimicaCards: OPEN_MIMICA_CARDS,',
    '  desenhoCards: OPEN_DESENHO_CARDS,',
    '  quemSouEuCards: OPEN_QUEM_SOU_EU_CARDS,',
    '  quizQuestions: OPEN_QUIZ_QUESTIONS,',
    '};',
    '',
    'function copyQuestion(question: QuizQuestion): QuizQuestion {',
    '  return { ...question, options: question.options.map((option) => ({ ...option })) };',
    '}',
    '',
    'export class MemoryOpenContentDataSource implements IOpenContentDataSource {',
    '  private readonly content: OpenContentSnapshot;',
    '',
    '  constructor(content: OpenContentSnapshot = OPEN_CONTENT) {',
    '    this.content = content;',
    '  }',
    '',
    '  async listForcaPuzzles(): Promise<ForcaPuzzle[]> {',
    '    return this.copy(() => this.content.forcaPuzzles.map((puzzle) => ({ ...puzzle })));',
    '  }',
    '',
    '  async listMimicaCards(): Promise<MimicaCard[]> {',
    '    return this.copy(() => this.content.mimicaCards.map((card) => ({ ...card })));',
    '  }',
    '',
    '  async listDesenhoCards(): Promise<DesenhoCard[]> {',
    '    return this.copy(() => this.content.desenhoCards.map((card) => ({ ...card })));',
    '  }',
    '',
    '  async listQuemSouEuCards(): Promise<QuemSouEuCard[]> {',
    '    return this.copy(() => this.content.quemSouEuCards.map((card) => ({ ...card })));',
    '  }',
    '',
    '  async listQuizQuestions(): Promise<QuizQuestion[]> {',
    '    return this.copy(() => this.content.quizQuestions.map(copyQuestion));',
    '  }',
    '',
    '  private copy<T>(read: () => T[]): T[] {',
    '    try {',
    '      return read();',
    '    } catch {',
    "      throw new DataSourceError('Não foi possível carregar os pacotes de conteúdo aberto.');",
    '    }',
    '  }',
    '}',
    '',
  ];
  fs.writeFileSync(OUTPUT_FILE, linhas.join('\n'), 'utf8');
}

// ─────────────────────────────────────────────────────────────────────────────

async function main() {
  if (process.argv.includes('--atualizar-cache')) {
    await atualizarCache({ tudo: process.argv.includes('--tudo') });
  }
  const cache = carregarCache();
  const acesso = criarAcesso(cache);
  const { forca, desenho, qse } = gerarConceitos(cache, acesso);
  const mimica = gerarMimica();
  const quiz = gerarQuiz(cache, acesso);
  const conteudo = { forca, mimica, desenho, qse, quiz };
  validar(conteudo);

  if (erros.length > 0) {
    console.error(`❌ ${erros.length} problema(s) — nada foi gravado:\n`);
    for (const e of erros) console.error(`  • ${e}`);
    process.exit(1);
  }
  emitir(conteudo);
  console.log(
    `✅ Gerado ${path.relative(ROOT, OUTPUT_FILE)}: Forca ${forca.length}, Mímica ${mimica.length}, ` +
      `Desenho ${desenho.length}, Quem Sou Eu? ${qse.length}, Quiz ${quiz.length}.`
  );
}

main().catch((erro) => {
  console.error(`❌ Falha na importação: ${erro.message}`);
  process.exit(1);
});
