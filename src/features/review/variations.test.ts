import { describe, expect, it } from 'vitest'
import {
  activeVariationMove,
  appendVariationMove,
  branchMoveHistory,
  createBranch,
  createVariationTree,
  deleteVariation,
  fenAtCursor,
  redoVariation,
  renameVariation,
  setVariationCursor,
  undoVariation,
  updateVariationMove,
  variationHierarchy,
} from './variations'

const move = (uci: string, fenAfter: string, fenBefore = 'start') => ({
  uci,
  san: uci,
  fenBefore,
  fenAfter,
  provisional: true,
})

describe('variation tree', () => {
  it('creates a branch and supports undo/redo', () => {
    let tree = createVariationTree()
    tree = createBranch(tree, 'main', 'start-fen', 12, 'Knight line')
    const id = tree.activeNodeId
    tree = appendVariationMove(tree, id, move('g1f3', 'after-f3'))
    expect(tree.nodes.find((node) => node.id === id)?.moves).toHaveLength(1)
    tree = undoVariation(tree)
    expect(fenAtCursor(tree)).toBe('start-fen')
    tree = redoVariation(tree)
    expect(fenAtCursor(tree)).toBe('after-f3')
  })

  it('renames and deletes nested branches', () => {
    let tree = createVariationTree()
    tree = createBranch(tree, 'main', 'a', 5)
    const parent = tree.activeNodeId
    tree = renameVariation(tree, parent, 'Queen sacrifice')
    tree = createBranch(tree, parent, 'b', 6)
    const child = tree.activeNodeId
    tree = deleteVariation(tree, parent)
    expect(tree.nodes.map((node) => node.id)).toEqual(['main'])
    expect(tree.nodes.find((node) => node.id === child)).toBeUndefined()
  })

  it('supports unlimited nested hierarchy, direct cursor jumps, and move updates', () => {
    let tree = createVariationTree()
    tree = createBranch(tree, 'main', 'fen-2', 2, 'Branch A')
    const branchA = tree.activeNodeId
    tree = appendVariationMove(tree, branchA, move('c7c5', 'fen-3', 'fen-2'))
    tree = appendVariationMove(tree, branchA, move('g1f3', 'fen-4', 'fen-3'))

    tree = createBranch(tree, branchA, 'fen-3', 3, 'Nested B')
    const branchB = tree.activeNodeId
    tree = appendVariationMove(tree, branchB, move('b1c3', 'fen-5', 'fen-3'))

    tree = createBranch(tree, branchB, 'fen-5', 4, 'Nested C')
    const branchC = tree.activeNodeId
    tree = appendVariationMove(tree, branchC, move('d7d6', 'fen-6', 'fen-5'))

    const hierarchy = variationHierarchy(tree)
    expect(hierarchy.map((h) => [h.node.name, h.depth])).toEqual([
      ['Branch A', 0],
      ['Nested B', 1],
      ['Nested C', 2],
    ])

    tree = updateVariationMove(tree, branchA, 0, { provisional: false, san: 'c5' })
    tree = setVariationCursor(tree, branchA, 1)
    expect(activeVariationMove(tree)?.san).toBe('c5')
    expect(activeVariationMove(tree)?.provisional).toBe(false)

    const hist = branchMoveHistory(tree, branchC, 1, ['e2e4', 'e7e5', 'g1f3', 'b8c6'])
    expect(hist).toEqual(['e2e4', 'e7e5', 'c7c5', 'b1c3', 'd7d6'])
  })
})
