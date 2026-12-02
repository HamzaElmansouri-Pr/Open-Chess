import { Chess, type PieceSymbol } from 'chess.js'

export type EndgameType = 'pawn' | 'rook' | 'bishop' | 'knight' | 'queen' | 'basic-mate' | 'other'

export function endgameType(fen: string): EndgameType {
  try {
    const chess = new Chess(fen)
    const pieces = chess.board().flat().filter((piece) => piece !== null)
    const typeCount = (type: PieceSymbol) => pieces.filter((piece) => piece?.type === type).length
    const pawns = typeCount('p')
    const rooks = typeCount('r')
    const bishops = typeCount('b')
    const knights = typeCount('n')
    const queens = typeCount('q')
    if (pawns === 0 && queens === 0 && rooks === 0 && bishops === 0 && knights === 0) return 'basic-mate'
    if (queens > 0) return 'queen'
    if (rooks > 0) return 'rook'
    if (pawns > 0) return 'pawn'
    if (bishops > 0 && knights === 0) return 'bishop'
    if (knights > 0 && bishops === 0) return 'knight'
    return 'other'
  } catch {
    return 'other'
  }
}

export function ruleOfTheSquare(pawnSquare: string, kingSquare: string, pawnColor: 'w' | 'b'): boolean {
  const pawnFile = pawnSquare.charCodeAt(0) - 96
  const pawnRank = Number(pawnSquare[1])
  const kingFile = kingSquare.charCodeAt(0) - 96
  const kingRank = Number(kingSquare[1])
  const promotionRank = pawnColor === 'w' ? 8 : 1
  const distance = Math.abs(promotionRank - pawnRank)
  const fileDistance = Math.abs(pawnFile - kingFile)
  const rankDistance = Math.abs(pawnRank - kingRank)
  return fileDistance <= distance && rankDistance <= distance
}
