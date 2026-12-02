import { describe, expect, it } from 'vitest'
import { engineProfile } from './profiles'

describe('engine profiles', () => {
  it('defines fast, standard and deep starting targets', () => {
    expect(engineProfile('fast')).toMatchObject({ depth: 14, movetime: 800, multipv: 2 })
    expect(engineProfile('standard')).toMatchObject({ depth: 18, movetime: 1200, multipv: 2 })
    expect(engineProfile('deep')).toMatchObject({ depth: 22, movetime: 2500, multipv: 3 })
  })

  it('uses custom values only for custom mode', () => {
    expect(engineProfile('custom', { depth: 16, movetime: 900, multipv: 4, hashMb: 64 })).toEqual({
      depth: 16,
      movetime: 900,
      multipv: 4,
      hashMb: 64,
    })
  })
})
