import { Chess } from 'chess.js'
import type { Quality } from './classify'
import type { PvLine, Score } from '../../engine/engine'

export interface VariationMove {
  uci: string
  san: string
  fenBefore: string
  fenAfter: string
  scoreBefore?: Score
  scoreAfter?: Score
  lines?: PvLine[]
  beforeLines?: PvLine[]
  quality?: Quality
  winLoss?: number
  bestUci?: string | null
  bestSan?: string | null
  replyUci?: string | null
  replySan?: string | null
  depth?: number
  isEngineReply?: boolean
  provisional: boolean
}

export interface VariationNode {
  id: string
  name: string
  parentId: string | null
  branchAtPly: number
  startFen: string
  moves: VariationMove[]
}

export interface VariationTree {
  nodes: VariationNode[]
  activeNodeId: string
  cursor: Record<string, number>
}

export function createVariationTree(): VariationTree {
  return {
    nodes: [{ id: 'main', name: 'Main line', parentId: null, branchAtPly: 0, startFen: '', moves: [] }],
    activeNodeId: 'main',
    cursor: { main: 0 },
  }
}

export function uidVariation(): string {
  return `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function currentNode(tree: VariationTree): VariationNode {
  return tree.nodes.find((node) => node.id === tree.activeNodeId) ?? tree.nodes[0]
}

export function cursorFor(tree: VariationTree, nodeId = tree.activeNodeId): number {
  return tree.cursor[nodeId] ?? 0
}

export function appendVariationMove(
  tree: VariationTree,
  nodeId: string,
  move: VariationMove,
): VariationTree {
  const cursor = cursorFor(tree, nodeId)
  const nodes = tree.nodes.map((node) =>
    node.id === nodeId ? { ...node, moves: [...node.moves.slice(0, cursor), move] } : node,
  )
  return {
    ...tree,
    nodes,
    cursor: { ...tree.cursor, [nodeId]: cursor + 1 },
  }
}

export function updateVariationMove(
  tree: VariationTree,
  nodeId: string,
  moveIndex: number,
  patch: Partial<VariationMove>,
): VariationTree {
  return {
    ...tree,
    nodes: tree.nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            moves: node.moves.map((saved, index) => (index === moveIndex ? { ...saved, ...patch } : saved)),
          }
        : node,
    ),
  }
}

export function createBranch(tree: VariationTree, parentId: string, startFen: string, branchAtPly: number, name?: string): VariationTree {
  const id = uidVariation()
  const node: VariationNode = {
    id,
    name: name ?? `Alternative ${tree.nodes.length}`,
    parentId,
    branchAtPly,
    startFen,
    moves: [],
  }
  return {
    nodes: [...tree.nodes, node],
    activeNodeId: id,
    cursor: { ...tree.cursor, [id]: 0 },
  }
}

export function renameVariation(tree: VariationTree, nodeId: string, name: string): VariationTree {
  return { ...tree, nodes: tree.nodes.map((node) => node.id === nodeId ? { ...node, name: name.trim() || node.name } : node) }
}

export function deleteVariation(tree: VariationTree, nodeId: string): VariationTree {
  if (nodeId === 'main') return tree
  const removed = new Set([nodeId])
  let changed = true
  while (changed) {
    changed = false
    for (const node of tree.nodes) {
      if (node.parentId && removed.has(node.parentId) && !removed.has(node.id)) {
        removed.add(node.id)
        changed = true
      }
    }
  }
  const nodes = tree.nodes.filter((node) => !removed.has(node.id))
  const cursor = { ...tree.cursor }
  for (const id of removed) delete cursor[id]
  const deletedActive = removed.has(tree.activeNodeId)
  return {
    nodes,
    activeNodeId: deletedActive ? (nodes.find((node) => node.id === tree.nodes.find((n) => n.id === nodeId)?.parentId)?.id ?? 'main') : tree.activeNodeId,
    cursor,
  }
}

export function setVariationCursor(tree: VariationTree, nodeId: string, pos: number): VariationTree {
  const node = tree.nodes.find((n) => n.id === nodeId)
  if (!node) return tree
  const clamped = Math.max(0, Math.min(node.moves.length, pos))
  return {
    ...tree,
    activeNodeId: nodeId,
    cursor: { ...tree.cursor, [nodeId]: clamped },
  }
}

export function undoVariation(tree: VariationTree): VariationTree {
  const nodeId = tree.activeNodeId
  if (nodeId === 'main') return tree
  const cursor = cursorFor(tree, nodeId)
  return { ...tree, cursor: { ...tree.cursor, [nodeId]: Math.max(0, cursor - 1) } }
}

export function redoVariation(tree: VariationTree): VariationTree {
  const node = currentNode(tree)
  if (node.id === 'main') return tree
  const cursor = cursorFor(tree, node.id)
  return { ...tree, cursor: { ...tree.cursor, [node.id]: Math.min(node.moves.length, cursor + 1) } }
}

export function fenAtCursor(tree: VariationTree): string {
  const node = currentNode(tree)
  if (node.id === 'main') return ''
  const cursor = cursorFor(tree, node.id)
  if (!cursor) return node.startFen
  return node.moves[cursor - 1]?.fenAfter ?? node.startFen
}

export function activeVariationMove(tree: VariationTree): VariationMove | undefined {
  const node = currentNode(tree)
  if (node.id === 'main') return undefined
  const cursor = cursorFor(tree, node.id)
  return cursor > 0 ? node.moves[cursor - 1] : undefined
}

export function variationHierarchy(tree: VariationTree): Array<{ node: VariationNode; depth: number }> {
  const byParent = new Map<string, VariationNode[]>()
  for (const node of tree.nodes) {
    if (!node.parentId) continue
    byParent.set(node.parentId, [...(byParent.get(node.parentId) ?? []), node])
  }
  const out: Array<{ node: VariationNode; depth: number }> = []
  const visit = (parentId: string, depth: number) => {
    for (const child of byParent.get(parentId) ?? []) {
      out.push({ node: child, depth })
      visit(child.id, depth + 1)
    }
  }
  visit('main', 0)
  return out
}

export function branchMoveHistory(
  tree: VariationTree,
  nodeId: string,
  moveCount: number,
  mainUcis: string[],
): string[] {
  if (nodeId === 'main') return mainUcis.slice(0, moveCount)
  const chain: VariationNode[] = []
  const byId = new Map(tree.nodes.map((node) => [node.id, node]))
  let cur = byId.get(nodeId)
  while (cur && cur.id !== 'main') {
    chain.unshift(cur)
    cur = cur.parentId ? byId.get(cur.parentId) : undefined
  }
  if (!chain.length) return mainUcis.slice(0, moveCount)
  const history = mainUcis.slice(0, chain[0].branchAtPly)
  for (let i = 0; i < chain.length; i++) {
    const node = chain[i]
    const next = chain[i + 1]
    const take = next ? Math.max(0, next.branchAtPly - node.branchAtPly) : moveCount
    for (let j = 0; j < Math.min(take, node.moves.length); j++) {
      history.push(node.moves[j].uci)
    }
  }
  return history
}

export function legalMovesFromFen(fen: string): string[] {
  try {
    const chess = new Chess(fen)
    return chess.moves({ verbose: true }).map((move) => move.from + move.to + (move.promotion ?? ''))
  } catch {
    return []
  }
}
