export type EngineProfile = 'fast' | 'standard' | 'deep' | 'custom'

export interface AnalysisProfile {
  depth: number
  movetime: number
  multipv: number
  hashMb: number
}

export function engineProfile(profile: EngineProfile, custom: Partial<AnalysisProfile> = {}): AnalysisProfile {
  if (profile === 'fast') return { depth: 14, movetime: 800, multipv: 2, hashMb: custom.hashMb ?? 32 }
  if (profile === 'standard') return { depth: 18, movetime: 1200, multipv: 2, hashMb: custom.hashMb ?? 32 }
  if (profile === 'deep') return { depth: 22, movetime: 2500, multipv: 3, hashMb: custom.hashMb ?? 128 }
  return {
    depth: custom.depth ?? 14,
    movetime: custom.movetime ?? 1200,
    multipv: custom.multipv ?? 2,
    hashMb: custom.hashMb ?? 32,
  }
}
