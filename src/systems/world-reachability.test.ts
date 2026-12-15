import { describe, expect, it } from 'vitest'
import { DIRECTIONS, MAPS, REGIONS, getInteraction, isTargetVisible, isWalkable, type Direction, type Position, type WorldMap, type WorldState } from '../world/maps'

const directions = Object.entries(DIRECTIONS) as [Direction, [number, number]][]
const allMaps = Object.values(MAPS)
const coordinates = (x: number, y: number) => x + ',' + y

function walkFrom(map: WorldMap, entry: Position, state: WorldState): Set<string> {
  const queue: [number, number][] = [[entry.x, entry.y]]
  const seen = new Set([coordinates(entry.x, entry.y)])
  const targets = new Set<string>()
  const exits = new Map(map.targets.filter((target) => target.auto).map((target) => [coordinates(target.x, target.y), target.id]))

  for (const [x, y] of queue) {
    for (const [facing, [dx, dy]] of directions) {
      const interaction = getInteraction({ map: map.id, x, y, facing }, state)
      if (interaction) targets.add(interaction.id)

      const next = coordinates(x + dx, y + dy)
      if (seen.has(next) || !isWalkable(map, x + dx, y + dy, state)) continue
      seen.add(next)

      // Stepping on an automatic gate takes the player out of the local map.
      const exit = exits.get(next)
      if (exit) targets.add(exit)
      else queue.push([x + dx, y + dy])
    }
  }
  return targets
}

describe('physical world access', () => {
  it('reaches every visible interaction from each arrival before and after Don Acacio appears', () => {
    for (const map of allMaps) {
      const entrances = REGIONS.map((region) => region.arrival).filter((arrival) => arrival.map === map.id)
      for (const origin of allMaps) {
        for (const target of origin.targets) {
          if (target.to?.map === map.id) entrances.push(target.to)
        }
      }
      expect(entrances.length, map.id).toBeGreaterThan(0)
      for (const entry of entrances) {
        for (const finalBossVisible of [false, true]) {
          const state = { finalBossVisible }
          expect(isWalkable(map, entry.x, entry.y, state), JSON.stringify(entry)).toBe(true)
          const reached = walkFrom(map, entry, state)
          const visible = map.targets.filter((target) => isTargetVisible(target, state))
          expect(visible.filter((target) => !reached.has(target.id)), JSON.stringify(entry)).toEqual([])
          expect([...reached].filter((id) => !visible.some((target) => target.id === id)), JSON.stringify(entry)).toEqual([])
        }
      }
    }
  })

  it('keeps ordinary roads open in both directions from the beginning', () => {
    for (const [index, region] of REGIONS.entries()) {
      const map = MAPS[region.id]
      for (const neighbour of [REGIONS[index - 1], REGIONS[index + 1]]) {
        if (!neighbour) continue
        const gate = map.targets.find((target) => target.to?.map === neighbour.id)
        expect(gate?.auto).toBe(true)
        expect(gate?.requires).toBeUndefined()
      }
    }
  })

  it('puts an identifiable face-to-face conversation at every settlement', () => {
    for (const { id } of REGIONS) {
      const targets = MAPS[id].targets
      const resident = targets.find((target) => target.id === `${id}-resident`)
      const partner = targets.find((target) => target.id === `${id}-observe`)
      if (!resident?.facing || !partner?.facing) throw new Error(`Missing conversation in ${id}`)
      expect(resident.speakingTo).toBe(partner.id)
      expect(partner.speakingTo).toBe(resident.id)
      expect(resident.name).not.toBe(partner.name)
      const [towardX, towardY] = DIRECTIONS[resident.facing]
      const [returnX, returnY] = DIRECTIONS[partner.facing]
      expect([resident.x + towardX, resident.y + towardY]).toEqual([partner.x, partner.y])
      expect([partner.x + returnX, partner.y + returnY]).toEqual([resident.x, resident.y])
    }
  })

  it('gives the absent challenger no interaction or collision footprint', () => {
    const map = MAPS.castillo
    const boss = map.targets.find((target) => target.id === 'castillo-master')
    if (!boss) throw new Error('Missing final challenger')
    const position = { map: map.id, x: boss.x - 1, y: boss.y, facing: 'right' } as const
    expect(getInteraction(position)?.id).not.toBe(boss.id)
    expect(isWalkable(map, boss.x, boss.y)).toBe(true)
    expect(getInteraction(position, { finalBossVisible: true })?.id).toBe(boss.id)
    expect(isWalkable(map, boss.x, boss.y, { finalBossVisible: true })).toBe(false)
  })
})
