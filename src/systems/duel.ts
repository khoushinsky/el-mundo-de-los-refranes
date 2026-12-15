import type { Difficulty } from './content'

export interface DuelState {
  player: number
  opponent: number
  maxPlayer: number
  maxOpponent: number
  combo: number
  status: 'active' | 'victory' | 'defeat'
  damage: { target: 'player' | 'opponent'; amount: number } | null
  round: number
}

export function startDuel(opponentResolve = 24, playerResolve = 22): DuelState {
  const maxPlayer = Math.max(1, Math.round(playerResolve))
  const maxOpponent = Math.max(1, Math.round(opponentResolve))
  return { player: maxPlayer, opponent: maxOpponent, maxPlayer, maxOpponent, combo: 0, status: 'active', damage: null, round: 1 }
}

export function takeTurn(state: DuelState, correct: boolean, difficulty: Difficulty, assisted = false): DuelState {
  if (state.status !== 'active') return state

  const round = state.round + 1
  if (correct) {
    const combo = assisted ? 0 : state.combo + 1
    const multiplier = Math.min(Math.max(0, combo - 1), 3)
    const attack = 4 + difficulty + multiplier * 2 - Number(assisted)
    const opponent = Math.max(0, state.opponent - attack)
    return {
      ...state,
      round,
      combo,
      opponent,
      status: opponent ? 'active' : 'victory',
      damage: { target: 'opponent', amount: state.opponent - opponent },
    }
  }

  const player = Math.max(0, state.player - (4 + difficulty))
  return {
    ...state,
    round,
    combo: 0,
    player,
    status: player ? 'active' : 'defeat',
    damage: { target: 'player', amount: state.player - player },
  }
}

export function recoverResolve(state: DuelState, amount = 6): DuelState {
  if (state.status !== 'active') return state
  return { ...state, player: Math.min(state.player + Math.max(0, amount), state.maxPlayer), damage: null }
}
