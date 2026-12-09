/**
 * Quiz Arena: a economia (chaves) e a pontuação (XP) passam pelo servidor.
 *
 * As regras do Firestore não deixam mais o navegador gravar xp, keys nem
 * contadores no próprio usuário (era assim que dava para inventar pontos).
 * O fluxo agora é:
 *   1. quizIniciar  — desconta ENTRY_COST chaves e abre uma partida;
 *   2. quizFinalizar — fecha a partida uma vez só e grava XP com teto.
 * As funções puras abaixo têm teste em quiz.test.js.
 */

const ENTRY_COST = 2
const DEFAULT_KEYS = 10
const PERGUNTAS = 5
const XP_MAX_POR_PERGUNTA = 30
const DURACAO_MIN_MS = 5 * 1000
const DURACAO_MAX_MS = 2 * 60 * 60 * 1000

/** Saldo atual de chaves (contas antigas sem o campo começam com DEFAULT_KEYS). */
function saldoChaves(user) {
  const k = user && typeof user.keys === "number" ? user.keys : DEFAULT_KEYS
  return Math.max(0, Math.floor(k))
}

/**
 * Valida o resultado enviado pelo navegador e devolve o que gravar,
 * ou { erro } se a partida não puder ser fechada.
 */
function avaliarResultado({ partida, uid, acertos, pontos, agora }) {
  if (!partida || partida.uid !== uid) return { erro: "partida-invalida" }
  if (partida.encerrada) return { erro: "partida-encerrada" }
  const duracao = agora - partida.inicio
  if (duracao < DURACAO_MIN_MS) return { erro: "rapido-demais" }
  if (duracao > DURACAO_MAX_MS) return { erro: "partida-expirada" }

  const a = Math.max(0, Math.min(PERGUNTAS, Math.floor(Number(acertos) || 0)))
  const teto = a * XP_MAX_POR_PERGUNTA
  const xp = Math.max(0, Math.min(teto, Math.floor(Number(pontos) || 0)))
  const perfeito = a === PERGUNTAS
  return { xp, acertos: a, perfeito, chavesBonus: perfeito ? 1 : 0 }
}

module.exports = { ENTRY_COST, DEFAULT_KEYS, PERGUNTAS, XP_MAX_POR_PERGUNTA, saldoChaves, avaliarResultado }
