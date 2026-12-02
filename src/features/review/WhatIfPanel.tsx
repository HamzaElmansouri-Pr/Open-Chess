import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { FloppyDisk, DownloadSimple, PencilSimple, Trash, Robot, Check, X } from '@phosphor-icons/react'
import { formatScore } from '../../engine/engine'
import { qualityColor, QualityIcon } from '../../board/QualityIcon'
import { cursorFor, variationHierarchy, type VariationTree } from './variations'
import type { AlternativeComparisonData, WhatIfConsequence } from './whatIf'
import type { CoachingResponse, CoachingTopic, SuggestedMove } from './whatIfCoach'
import { moveNumberLabel } from './moveNumber'
import type { Explanation } from './explain'

export type EngineDifficulty = 'beginner' | 'casual' | 'club' | 'master' | 'max'

export const ENGINE_DIFFICULTY_OPTIONS: Record<EngineDifficulty, { elo?: number; skill: number; depth: number; movetime: number }> = {
  beginner: { skill: 2, depth: 6, movetime: 200 },
  casual: { elo: 1350, skill: 7, depth: 10, movetime: 350 },
  club: { elo: 1650, skill: 12, depth: 12, movetime: 500 },
  master: { elo: 2100, skill: 17, depth: 14, movetime: 800 },
  max: { skill: 20, depth: 16, movetime: 1000 },
}

export function EngineOpponentControls({
  userColor,
  onUserColorChange,
  difficulty,
  onDifficultyChange,
  engineAuto,
  onEngineAutoChange,
  canReplyNow,
  engineThinking,
  onTriggerEngineReply,
}: {
  userColor: 'w' | 'b'
  onUserColorChange: (color: 'w' | 'b') => void
  difficulty: EngineDifficulty
  onDifficultyChange: (d: EngineDifficulty) => void
  engineAuto: boolean
  onEngineAutoChange: (auto: boolean) => void
  canReplyNow: boolean
  engineThinking: boolean
  onTriggerEngineReply: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="mt-2 grid gap-2 rounded-md bg-panel-2 p-2.5">
      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0 text-[12px] font-bold text-fg-3">
          {t('review.userColor')}
          <select
            className="field mt-1 min-w-0"
            value={userColor}
            onChange={(e) => onUserColorChange(e.target.value as 'w' | 'b')}
          >
            <option value="w">{t('common.white')}</option>
            <option value="b">{t('common.black')}</option>
          </select>
        </label>
        <label className="min-w-0 text-[12px] font-bold text-fg-3">
          {t('review.engineDifficulty')}
          <select
            className="field mt-1 min-w-0"
            value={difficulty}
            onChange={(e) => onDifficultyChange(e.target.value as EngineDifficulty)}
          >
            <option value="beginner">{t('review.diff.beginner')}</option>
            <option value="casual">{t('review.diff.casual')}</option>
            <option value="club">{t('review.diff.club')}</option>
            <option value="master">{t('review.diff.master')}</option>
            <option value="max">{t('review.diff.max')}</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-9 items-center text-[12px] font-bold">
          <input
            type="checkbox"
            checked={engineAuto}
            onChange={(e) => onEngineAutoChange(e.target.checked)}
            className="mr-2"
          />
          {t('review.autoReply')}
        </label>
        <button
          className="btn btn-ghost min-h-9 px-2.5 py-1 text-[12px]"
          disabled={!canReplyNow || engineThinking}
          onClick={onTriggerEngineReply}
        >
          <Robot size={15} weight="bold" />
          {engineThinking ? t('review.engineThinking') : t('review.playEngineMove')}
        </button>
      </div>
    </div>
  )
}

export function VariationTreePanel({
  tree,
  onSwitch,
  onSelectCursor,
  onRename,
  onDelete,
  onSave,
  onExportPgn,
}: {
  tree: VariationTree
  onSwitch: (nodeId: string) => void
  onSelectCursor: (nodeId: string, cursor: number) => void
  onRename: (nodeId: string, name: string) => void
  onDelete: (nodeId: string) => void
  onSave: () => void
  onExportPgn: () => void
}) {
  const { t } = useTranslation()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const hierarchy = variationHierarchy(tree)

  const startEdit = (id: string, currentName: string) => {
    setEditingId(id)
    setDraftName(currentName)
  }

  const commitEdit = (id: string) => {
    if (draftName.trim()) onRename(id, draftName.trim())
    setEditingId(null)
  }

  return (
    <div className="border-b border-line p-3">
      <div className="mb-2 flex items-center gap-1.5">
        <h2 className="text-[13px] font-extrabold">{t('review.variations')}</h2>
        <button
          className="btn btn-ghost ml-auto px-2 py-1 text-[12px]"
          onClick={onSave}
          title={t('review.saveVariations')}
        >
          <FloppyDisk size={14} weight="bold" /> {t('review.saveVariations')}
        </button>
        <button
          className="btn btn-ghost px-2 py-1 text-[12px]"
          onClick={onExportPgn}
          title={t('review.exportPgn')}
        >
          <DownloadSimple size={14} weight="bold" /> {t('review.exportPgn')}
        </button>
      </div>

      <button
        className={`mb-1 flex w-full items-center rounded px-2 py-1.5 text-left text-[13px] ${tree.activeNodeId === 'main' ? 'bg-raise-2 font-bold' : 'hover:bg-raise'}`}
        onClick={() => onSwitch('main')}
      >
        {t('review.mainLine')}
      </button>

      <div className="grid gap-1">
        {hierarchy.map(({ node, depth }) => {
          const active = tree.activeNodeId === node.id
          const cur = cursorFor(tree, node.id)
          return (
            <div
              key={node.id}
              className={`rounded border border-transparent px-1.5 py-1 ${active ? 'border-line bg-raise-2' : 'hover:bg-raise'}`}
              style={{ marginLeft: `${Math.min(depth, 3) * 10}px` }}
            >
              <div className="flex items-center gap-1">
                {editingId === node.id ? (
                  <div className="flex flex-1 items-center gap-1">
                    <input
                      className="field h-9 flex-1 px-2 text-[12px] lg:h-7"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(node.id)
                        if (e.key === 'Escape') setEditingId(null)
                      }}
                      aria-label={t('review.renameVariation')}
                      autoFocus
                    />
                    <button
                      className="btn btn-ghost btn-icon min-h-9 min-w-9 lg:min-h-7 lg:min-w-7"
                      onClick={() => commitEdit(node.id)}
                      aria-label={t('common.save')}
                    >
                      <Check size={14} weight="bold" />
                    </button>
                    <button
                      className="btn btn-ghost btn-icon min-h-9 min-w-9 lg:min-h-7 lg:min-w-7"
                      onClick={() => setEditingId(null)}
                      aria-label={t('common.cancel')}
                    >
                      <X size={14} weight="bold" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      className="min-h-9 min-w-0 flex-1 truncate text-left text-[13px] font-semibold lg:min-h-0"
                      onClick={() => onSwitch(node.id)}
                    >
                      {node.name} <span className="tabular text-fg-3">({node.moves.length})</span>
                    </button>
                    <button
                      className="btn btn-ghost btn-icon min-h-9 min-w-9 lg:min-h-7 lg:min-w-7"
                      onClick={() => startEdit(node.id, node.name)}
                      aria-label={t('review.renameVariation')}
                      title={t('review.renameVariation')}
                    >
                      <PencilSimple size={14} weight="bold" />
                    </button>
                    <button
                      className="btn btn-ghost btn-icon min-h-9 min-w-9 text-danger lg:min-h-7 lg:min-w-7"
                      onClick={() => onDelete(node.id)}
                      aria-label={t('review.deleteVariation')}
                      title={t('review.deleteVariation')}
                    >
                      <Trash size={14} weight="bold" />
                    </button>
                  </>
                )}
              </div>

              {node.moves.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {node.moves.map((m, idx) => {
                    const selected = active && cur === idx + 1
                    const label = moveNumberLabel(1, m.fenBefore, '...')
                    return (
                      <button
                        key={`${node.id}-${idx}-${m.uci}`}
                        className={`rounded px-2 py-1 text-[12px] tabular transition-colors ${
                          selected ? 'bg-accent text-[#fff] font-bold' : 'bg-panel-2 text-fg-2 hover:bg-raise'
                        }`}
                        onClick={() => onSelectCursor(node.id, idx + 1)}
                      >
                        <span className="mr-0.5 opacity-75">{label}</span>
                        {m.san}
                        {m.isEngineReply && <span className="ml-1 text-[10px] opacity-75">CPU</span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function AlternativeComparisonPanel({
  comparison,
  describeWhy,
}: {
  comparison: AlternativeComparisonData
  describeWhy: (why: Explanation, t: TFunction, lang: string) => string
}) {
  const { t, i18n } = useTranslation()
  const delta = comparison.expectedScoreDiff
  const deltaFormatted = delta === null ? '—' : `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`

  return (
    <div className="border-b border-line p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-extrabold">{t('review.alternativeComparison')}</h2>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
            comparison.provisional ? 'bg-panel-2 text-warn' : 'bg-panel-2 text-fg-2'
          }`}
        >
          {comparison.provisional
            ? t('review.provisionalShort', { d: comparison.depth })
            : t('review.finalizedDepth', { d: comparison.depth })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[12px]">
        <div className="rounded-md bg-panel-2 p-2">
          <span className="block text-fg-3">{t('review.originalMove')}</span>
          <div className="mt-0.5 flex items-center gap-1">
            <b>{comparison.originalSan ?? '—'}</b>
            {comparison.originalQuality && (
              <span style={{ color: qualityColor(comparison.originalQuality) }}>
                {t(`review.q.${comparison.originalQuality}`)}
              </span>
            )}
          </div>
          <div className="mt-1 tabular text-fg-3">
            {comparison.originalScoreAfter
              ? `${t('review.after')}: ${formatScore(comparison.originalScoreAfter)}`
              : ''}
            {comparison.originalLoss !== undefined
              ? ` · ${t('review.lossShort', { value: comparison.originalLoss.toFixed(1) })}`
              : ''}
          </div>
        </div>

        <div className="rounded-md bg-panel-2 p-2">
          <span className="block text-fg-3">{t('review.alternativeMove')}</span>
          <div className="mt-0.5 flex items-center gap-1">
            <QualityIcon quality={comparison.alternativeQuality} size={16} />
            <b>{comparison.alternativeSan}</b>
            <span style={{ color: qualityColor(comparison.alternativeQuality) }}>
              {t(`review.q.${comparison.alternativeQuality}`)}
            </span>
          </div>
          <div className="mt-1 tabular text-fg-3">
            {t('review.after')}: {formatScore(comparison.scoreAfter)} · {t('review.lossShort', { value: comparison.alternativeLoss.toFixed(1) })}
          </div>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
        <span>{t('review.before')} <b className="tabular">{formatScore(comparison.scoreBefore)}</b></span>
        <span>{t('review.best')} <b>{comparison.bestSan ?? '—'}</b></span>
        <span>
          {t('review.expectedDelta')}{' '}
          <b className={`tabular ${delta !== null && delta >= 3 ? 'text-accent' : delta !== null && delta <= -3 ? 'text-danger' : ''}`}>
            {deltaFormatted}
          </b>
        </span>
      </div>

      {comparison.opponentBestReplySan && (
        <div className="mt-2 rounded-md bg-panel-2 px-2.5 py-1.5 text-[12px]">
          <span className="font-bold text-fg-3">{t('review.opponentReply')}: </span>
          <b>{comparison.opponentBestReplySan}</b>
          {comparison.opponentBestLineSan.length > 1 && (
            <span className="ml-1.5 text-fg-2">({comparison.opponentBestLineSan.join(' ')})</span>
          )}
        </div>
      )}

      <p className="mt-2 text-[12px] leading-snug text-fg">
        {t(`review.compareReason.${comparison.reasonKey}`, {
          alt: comparison.alternativeSan,
          orig: comparison.originalSan ?? '—',
          best: comparison.bestSan ?? comparison.alternativeSan,
          delta: deltaFormatted,
          loss: comparison.alternativeLoss.toFixed(1),
        })}
      </p>

      {comparison.consequences.length > 0 && (
        <ul className="mt-1.5 grid gap-1 text-[12px] text-fg-2">
          {comparison.consequences.slice(0, 3).map((item, idx) => (
            <li key={idx}>• {describeConsequence(item, t, i18n.language, describeWhy)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function describeConsequence(
  item: WhatIfConsequence,
  t: TFunction,
  lang: string,
  describeWhy: (why: Explanation, t: TFunction, lang: string) => string,
): string {
  switch (item.kind) {
    case 'checkmate':
      return t('review.consequence.checkmate')
    case 'check':
      return t('review.consequence.check')
    case 'capture':
      return t('review.consequence.capture', {
        piece: t(`common.piece.${pieceName(item.piece)}`),
        square: item.square,
      })
    case 'sacrifice':
      return t('review.consequence.sacrifice')
    case 'createsFork':
      return t('review.consequence.fork', {
        count: item.targets.length,
      })
    case 'createsPin':
      return t('review.consequence.pin', {
        pinned: t(`review.pieceOn.${item.pinned.piece}`, { square: item.pinned.square }),
        behind: t(`review.pieceOn.${item.behind.piece}`, { square: item.behind.square }),
      })
    case 'trapsPiece':
      return t('review.consequence.trap', {
        piece: t(`review.pieceOn.${item.piece.piece}`, { square: item.piece.square }),
      })
    case 'tactical':
      return describeWhy(item.explanation, t, lang)
    case 'positional':
      return t(`review.consequence.pos_${item.key}`, { detail: item.detail })
  }
}

function pieceName(p: string): string {
  switch (p) {
    case 'p': return 'pawn'
    case 'n': return 'knight'
    case 'b': return 'bishop'
    case 'r': return 'rook'
    case 'q': return 'queen'
    default: return 'king'
  }
}

const PRESET_TOPICS: CoachingTopic[] = [
  'whyWorse',
  'sacrifice',
  'opponentReply',
  'defend',
  'exchange',
  'otherGoodMove',
  'strategicPlan',
]

export function InteractiveCoachingPanel({
  busy,
  response,
  onAskTopic,
  onAskQuestion,
  onApplySuggestedMove,
}: {
  busy: boolean
  response: CoachingResponse | null
  onAskTopic: (topic: CoachingTopic) => void
  onAskQuestion: (question: string) => void
  onApplySuggestedMove: (move: SuggestedMove) => void
}) {
  const { t } = useTranslation()
  const [question, setQuestion] = useState('')

  const submit = () => {
    const trimmed = question.trim()
    if (!trimmed || busy) return
    onAskQuestion(trimmed)
  }

  return (
    <div className="border-b border-line p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-[13px] font-extrabold">{t('review.coach.title')}</h2>
        <span className="text-[11px] font-semibold text-fg-3">{t('review.coach.localVerified')}</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESET_TOPICS.map((topic) => (
          <button
            key={topic}
            className="btn btn-ghost min-h-9 px-2.5 py-1.5 text-left text-[12px] lg:min-h-0"
            disabled={busy}
            onClick={() => onAskTopic(topic)}
          >
            {t(`review.coach.q.${topic}`)}
          </button>
        ))}
      </div>

      <div className="mt-2 flex gap-1.5">
        <input
          className="field flex-1 text-[12px]"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit()
          }}
          placeholder={t('review.askCoachPlaceholder')}
          aria-label={t('review.askCoach')}
        />
        <button
          className="btn btn-primary px-3 text-[12px]"
          disabled={!question.trim() || busy}
          onClick={submit}
        >
          {busy ? t('review.coaching') : t('review.coach.ask')}
        </button>
      </div>

      {response && (
        <div className="mt-2 rounded-md bg-panel-2 p-2.5 text-[12px] leading-relaxed">
          <p className="text-fg">{response.answer}</p>
          {response.lineSan.length > 0 && (
            <p className="mt-1 text-fg-3">
              {t('review.coach.verifiedLine')}: <span className="font-mono text-fg-2">{response.lineSan.join(' ')}</span>
            </p>
          )}
          {response.suggestedMoves.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {response.suggestedMoves.map((move) => (
                <button
                  key={`${move.uci}-${move.fromBefore ? 'p' : 'c'}`}
                  className="btn min-h-9 px-2.5 py-1 text-[12px] font-bold lg:min-h-0"
                  onClick={() => onApplySuggestedMove(move)}
                >
                  {move.san}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
