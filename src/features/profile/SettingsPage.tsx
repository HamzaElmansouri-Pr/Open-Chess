import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader, Panel, Segmented, Toggle } from '../../ui/kit'
import { useSettings, PIECE_SETS, SOUND_SETS, LANGS, LANG_NAMES, type BoardTheme } from '../../settings'
import { play, preloadSounds } from '../../chess/sounds'
import { REPO_URL } from '../../ui/links'
import { listOllamaModels } from '../../coaching/ollama'

const KNIGHTS = import.meta.glob('../../assets/pieces/*/wN.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const KINGS = import.meta.glob('../../assets/pieces/*/bK.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const pieceUrl = (all: Record<string, string>, set: string) => Object.entries(all).find(([k]) => k.includes(`/${set}/`))?.[1]

const BOARDS: { id: BoardTheme; light: string; dark: string }[] = [
  { id: 'green', light: '#ebecd0', dark: '#739552' },
  { id: 'brown', light: '#f0d9b5', dark: '#b58863' },
  { id: 'blue', light: '#dee3e6', dark: '#8ca2ad' },
  { id: 'gray', light: '#d9d9d9', dark: '#a1a1a1' },
  { id: 'purple', light: '#e8e1ef', dark: '#9a7fb3' },
]

export default function SettingsPage() {
  const { t } = useTranslation()
  const s = useSettings()
  const [ollamaModels, setOllamaModels] = useState<{ name: string }[]>([])
  const [ollamaStatus, setOllamaStatus] = useState('')
  return (
    <div className="mx-auto max-w-2xl pb-8">
      <PageHeader title={t('settings.title')} />
      <div className="grid gap-4 px-4 lg:px-6">
        <Panel className="grid gap-4 p-4">
          <label>
            <span className="mb-1 block text-[13px] font-bold">{t('settings.trainingSession')}</span>
            <select
              className="field"
              value={s.trainingSessionMinutes}
              onChange={(event) => s.set({ trainingSessionMinutes: event.target.value as 15 | 30 | 60 | 'custom' })}
            >
              <option value="15">15 {t('settings.minutes')}</option>
              <option value="30">30 {t('settings.minutes')}</option>
              <option value="60">60 {t('settings.minutes')}</option>
              <option value="custom">{t('settings.sessionCustom')}</option>
            </select>
          </label>
          {s.trainingSessionMinutes === 'custom' && (
            <label>
              <span className="mb-1 block text-[13px] font-bold">{t('settings.customMinutes')}</span>
              <input
                type="number"
                min="15"
                max="180"
                className="field"
                value={s.customTrainingMinutes}
                onChange={(event) => s.set({ customTrainingMinutes: Math.max(15, Math.min(180, Number(event.target.value) || 15)) })}
              />
            </label>
          )}
        </Panel>
        <Panel className="grid gap-4 p-4">
          <Toggle
            checked={s.ollamaEnabled}
            onChange={(value) => s.set({ ollamaEnabled: value })}
            label={t('settings.ollamaEnabled')}
            hint={t('settings.ollamaHint')}
          />
          {s.ollamaEnabled && (
            <>
              <label>
                <span className="mb-1 block text-[13px] font-bold">{t('settings.ollamaUrl')}</span>
                <input
                  type="url"
                  className="field"
                  value={s.ollamaUrl}
                  onChange={(event) => s.set({ ollamaUrl: event.target.value })}
                />
              </label>
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[240px] flex-1">
                  <span className="mb-1 block text-[13px] font-bold">{t('settings.ollamaModel')}</span>
                  <select
                    className="field"
                    value={s.ollamaModel}
                    onChange={(event) => s.set({ ollamaModel: event.target.value })}
                  >
                    <option value="">—</option>
                    {ollamaModels.map((model) => <option key={model.name} value={model.name}>{model.name}</option>)}
                  </select>
                </label>
                <button
                  className="btn"
                  onClick={async () => {
                    setOllamaStatus(t('settings.ollamaDiscovering'))
                    try {
                      const models = await listOllamaModels(s.ollamaUrl)
                      setOllamaModels(models)
                      if (!s.ollamaModel && models[0]) s.set({ ollamaModel: models[0].name })
                      setOllamaStatus(t('settings.ollamaFound', { count: models.length }))
                    } catch {
                      setOllamaModels([])
                      setOllamaStatus(t('settings.ollamaUnavailable'))
                    }
                  }}
                >
                  {t('settings.ollamaDiscover')}
                </button>
              </div>
              {ollamaStatus && <p className="text-[13px] text-fg-3" role="status">{ollamaStatus}</p>}
              <label>
                <span className="mb-1 block text-[13px] font-bold">{t('settings.coachingDifficulty')}</span>
                <select
                  className="field"
                  value={s.coachingDifficulty}
                  onChange={(event) => s.set({ coachingDifficulty: event.target.value as 'beginner' | 'club' | 'advanced' })}
                >
                  <option value="beginner">{t('settings.difficultyBeginner')}</option>
                  <option value="club">{t('settings.difficultyClub')}</option>
                  <option value="advanced">{t('settings.difficultyAdvanced')}</option>
                </select>
              </label>
            </>
          )}
        </Panel>

        <Panel className="grid gap-4 p-4">
          <div>
            <label htmlFor="engine-profile" className="font-semibold">{t('settings.engineProfile')}</label>
            <select
              id="engine-profile"
              className="field mt-2"
              value={s.engineProfile}
              onChange={(e) => s.set({ engineProfile: e.target.value as 'fast' | 'standard' | 'deep' | 'custom' })}
            >
              <option value="fast">{t('settings.profileFast')}</option>
              <option value="standard">{t('settings.profileStandard')}</option>
              <option value="deep">{t('settings.profileDeep')}</option>
              <option value="custom">{t('settings.profileCustom')}</option>
            </select>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold text-fg-3">{t('settings.language')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {LANGS.map((l) => (
                <button
                  key={l}
                  lang={l}
                  onClick={() => s.set({ lang: l })}
                  aria-pressed={s.lang === l}
                  className={`min-h-10 rounded-md text-[14px] font-bold transition-colors duration-150 ${
                    s.lang === l ? 'bg-raise-2 text-fg ring-2 ring-accent' : 'bg-panel-2 text-fg-2 hover:bg-raise'
                  }`}
                >
                  {LANG_NAMES[l]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold text-fg-3">{t('settings.theme')}</div>
            <Segmented
              value={s.theme}
              onChange={(theme) => s.set({ theme })}
              options={[
                { value: 'system', label: t('settings.system') },
                { value: 'dark', label: t('settings.dark') },
                { value: 'light', label: t('settings.light') },
              ]}
            />
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold text-fg-3">{t('settings.board')}</div>
            <div className="grid grid-cols-5 gap-2">
              {BOARDS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => s.set({ board: b.id })}
                  className={`grid aspect-square grid-cols-2 overflow-hidden rounded-md transition-transform duration-150 active:scale-[0.97] ${
                    s.board === b.id ? 'ring-3 ring-accent ring-offset-2 ring-offset-panel' : ''
                  }`}
                  aria-label={t(`settings.boardColors.${b.id}`)}
                  aria-pressed={s.board === b.id}
                >
                  <span style={{ background: b.light }} />
                  <span style={{ background: b.dark }} />
                  <span style={{ background: b.dark }} />
                  <span style={{ background: b.light }} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-bold text-fg-3">{t('settings.pieces')}</div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {PIECE_SETS.map((p) => (
                <button
                  key={p}
                  onClick={() => s.set({ pieces: p })}
                  aria-pressed={s.pieces === p}
                  className={`flex flex-col items-center gap-1 rounded-lg p-2 transition-[background-color,transform] duration-150 active:scale-[0.97] ${
                    s.pieces === p ? 'bg-raise-2 ring-2 ring-accent' : 'bg-panel-2 hover:bg-raise'
                  }`}
                >
                  <span className="flex">
                    <img src={pieceUrl(KNIGHTS, p)} width={38} height={38} alt="" />
                    <img src={pieceUrl(KINGS, p)} width={38} height={38} alt="" />
                  </span>
                  <span className="text-[12px] font-semibold capitalize text-fg-2">{p}</span>
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <Panel className="divide-y divide-line px-4">
          <Toggle checked={s.sound} onChange={(v) => s.set({ sound: v })} label={t('settings.sound')} />
          {s.sound && (
            <div className="py-3">
              <div className="mb-1.5 text-[13px] font-bold text-fg-3">{t('settings.soundSet')}</div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                {SOUND_SETS.map((set) => (
                  <button
                    key={set}
                    onClick={() => {
                      s.set({ soundSet: set })
                      preloadSounds(set)
                      // let the user hear it: a move, then a capture
                      play('move')
                      setTimeout(() => play('capture'), 380)
                    }}
                    aria-pressed={s.soundSet === set}
                    className={`min-h-10 rounded-md text-[14px] font-bold transition-colors duration-150 ${
                      s.soundSet === set ? 'bg-raise-2 text-fg ring-2 ring-accent' : 'bg-panel-2 text-fg-2 hover:bg-raise'
                    }`}
                  >
                    {t(`settings.soundSets.${set}`)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Toggle checked={s.haptics} onChange={(v) => s.set({ haptics: v })} label={t('settings.haptics')} />
          <Toggle checked={s.coords} onChange={(v) => s.set({ coords: v })} label={t('settings.coords')} />
          <Toggle checked={s.showDests} onChange={(v) => s.set({ showDests: v })} label={t('settings.showDests')} />
          <Toggle checked={s.animation} onChange={(v) => s.set({ animation: v })} label={t('settings.animation')} />
          <Toggle checked={s.highContrast} onChange={(v) => s.set({ highContrast: v })} label={t('settings.highContrast')} hint={t('settings.highContrastHint')} />
          <Toggle checked={s.autoQueen} onChange={(v) => s.set({ autoQueen: v })} label={t('settings.autoQueen')} />
        </Panel>

        <Panel className="grid gap-4 p-4">
          <div>
            <label htmlFor="depth" className="flex items-center justify-between font-semibold">
              {t('settings.reviewDepth')} <span className="tabular text-fg-2">{s.reviewDepth}</span>
            </label>
            <input
              id="depth"
              type="range"
              min={10}
              max={20}
              value={s.reviewDepth}
              onChange={(e) => s.set({ reviewDepth: Number(e.target.value) })}
              className="mt-2 w-full accent-[var(--accent)]"
            />
            <p className="text-[13px] text-fg-3">{t('settings.reviewDepthHelp')}</p>
          </div>
          {s.engineProfile === 'custom' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <label>
                <span className="mb-1 block text-[13px] font-semibold">{t('settings.reviewMovetime')}</span>
                <input
                  type="number"
                  min="100"
                  max="10000"
                  step="100"
                  className="field"
                  value={s.reviewMovetime}
                  onChange={(e) => s.set({ reviewMovetime: Math.max(100, Math.min(10000, Number(e.target.value) || 100)) })}
                />
              </label>
              <label>
                <span className="mb-1 block text-[13px] font-semibold">{t('settings.reviewMultipv')}</span>
                <input
                  type="number"
                  min="1"
                  max="5"
                  className="field"
                  value={s.reviewMultipv}
                  onChange={(e) => s.set({ reviewMultipv: Math.max(1, Math.min(5, Number(e.target.value) || 1)) })}
                />
              </label>
              <label>
                <span className="mb-1 block text-[13px] font-semibold">{t('settings.engineHashMb')}</span>
                <select
                  className="field"
                  value={s.engineHashMb}
                  onChange={(e) => s.set({ engineHashMb: Number(e.target.value) })}
                >
                  <option value="16">16 MB</option>
                  <option value="32">32 MB</option>
                  <option value="64">64 MB</option>
                  <option value="128">128 MB</option>
                  <option value="256">256 MB</option>
                </select>
              </label>
            </div>
          )}
          <div>
            <label htmlFor="lichess-token" className="font-semibold">
              {t('settings.lichessToken')}
            </label>
            <input
              id="lichess-token"
              type="password"
              autoComplete="off"
              className="field mt-2 font-mono text-[13px]"
              value={s.lichessToken}
              onChange={(e) => s.set({ lichessToken: e.target.value })}
              placeholder="lip_…"
            />
            <p className="mt-1 text-[13px] text-fg-3">
              {t('settings.lichessTokenHelp')}{' '}
              <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="font-semibold text-accent underline underline-offset-2">
                lichess.org/account/oauth/token
              </a>
            </p>
          </div>
        </Panel>

        <p className="px-1 text-[13px] text-fg-3">
          {t('settings.about')}{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="font-semibold text-accent underline underline-offset-2">
            {t('settings.source')}
          </a>
        </p>
      </div>
    </div>
  )
}
