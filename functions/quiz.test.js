const test = require("node:test")
const assert = require("node:assert")
const { saldoChaves, avaliarResultado, DEFAULT_KEYS } = require("./quiz")

const agora = 1_000_000
const partida = { uid: "u1", inicio: agora - 60_000, encerrada: false }

test("saldo: conta antiga sem chaves começa com o padrão", () => {
  assert.strictEqual(saldoChaves({}), DEFAULT_KEYS)
  assert.strictEqual(saldoChaves({ keys: 3 }), 3)
  assert.strictEqual(saldoChaves({ keys: -4 }), 0)
})

test("resultado normal grava o XP dentro do teto", () => {
  const r = avaliarResultado({ partida, uid: "u1", acertos: 3, pontos: 40, agora })
  assert.deepStrictEqual(r, { xp: 40, acertos: 3, perfeito: false, chavesBonus: 0 })
})

test("pontos acima do teto são cortados", () => {
  const r = avaliarResultado({ partida, uid: "u1", acertos: 2, pontos: 9999, agora })
  assert.strictEqual(r.xp, 60)
})

test("acertos acima de 5 viram 5; perfeito ganha 1 chave", () => {
  const r = avaliarResultado({ partida, uid: "u1", acertos: 50, pontos: 50, agora })
  assert.strictEqual(r.acertos, 5)
  assert.strictEqual(r.chavesBonus, 1)
})

test("partida de outra pessoa, encerrada, rápida demais ou expirada é recusada", () => {
  assert.strictEqual(avaliarResultado({ partida, uid: "u2", acertos: 1, pontos: 10, agora }).erro, "partida-invalida")
  assert.strictEqual(avaliarResultado({ partida: { ...partida, encerrada: true }, uid: "u1", acertos: 1, pontos: 10, agora }).erro, "partida-encerrada")
  assert.strictEqual(avaliarResultado({ partida: { ...partida, inicio: agora - 1000 }, uid: "u1", acertos: 1, pontos: 10, agora }).erro, "rapido-demais")
  assert.strictEqual(avaliarResultado({ partida: { ...partida, inicio: agora - 3 * 3600_000 }, uid: "u1", acertos: 1, pontos: 10, agora }).erro, "partida-expirada")
})
