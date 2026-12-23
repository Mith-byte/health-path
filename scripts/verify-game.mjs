import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
})
try {
  const { DISEASE_PATHS } = await server.ssrLoadModule('/src/data/paths.ts')
  const { gameReducer, INITIAL_GAME_STATE } = await server.ssrLoadModule('/src/engine/gameReducer.ts')
  assert.equal(DISEASE_PATHS.length, 10)
  assert.equal(new Set(DISEASE_PATHS.map((path) => path.id)).size, 10)
  const gateIds = new Set()
  for (const path of DISEASE_PATHS) {
    assert.equal(path.gates.length, 10)
    assert.ok(path.earlyWarning && path.passThreshold > 0 && path.passThreshold <= 100)
    for (const gate of path.gates) {
      assert.ok(!gateIds.has(gate.id))
      gateIds.add(gate.id)
      assert.ok(gate.prompt && gate.left.label && gate.right.label)
      assert.ok(gate.left.feedback && gate.right.feedback)
      assert.ok(gate.left.resistanceChange * gate.right.resistanceChange < 0)
    }
    for (const safer of [true, false]) {
      let state = gameReducer(INITIAL_GAME_STATE, { type: 'START_PATH', path })
      for (const gate of path.gates) {
        const side = (gate.left.resistanceChange > 0) === safer ? 'left' : 'right'
        const action = { type: 'CHOOSE_GATE', gateId: gate.id, side }
        state = gameReducer(state, action)
        assert.ok(state.resistance >= 0 && state.resistance <= 100)
        assert.equal(gameReducer(state, action), state)
      }
      assert.equal(state.status, 'encounter_ready')
      assert.equal(state.choices.length, 10)
      assert.equal(state.resistance >= path.passThreshold, safer)
    }
  }
  assert.equal(gateIds.size, 100)
  console.log('10 patika, 100 kapı ve sonuç geçişleri doğrulandı.')
} finally {
  await server.close()
}
