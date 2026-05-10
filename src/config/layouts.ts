export type Rect = { x: number; y: number; w: number; h: number }

export const STRIP = {
  width: 720,
  padding: 32,
  gap: 20,
  slotRadius: 16,
} as const

export const CUT_OPTIONS = [2, 3, 4, 5] as const
export type CutCount = (typeof CUT_OPTIONS)[number]

const slotsCache = new Map<number, Rect[]>()

/**
 * 세로 네컷 스트립 슬롯. `cutCount`는 2~5.
 * 각 슬롯 가로:세로 = 3:4
 */
export function getSlots(cutCount: CutCount): Rect[] {
  const cached = slotsCache.get(cutCount)
  if (cached) return cached

  const pad = STRIP.padding
  const gap = STRIP.gap
  const innerW = STRIP.width - pad * 2
  const slotH = Math.round((innerW * 4) / 3)
  const slots: Rect[] = Array.from({ length: cutCount }, (_, i) => ({
    x: pad,
    y: pad + i * (slotH + gap),
    w: innerW,
    h: slotH,
  }))
  slotsCache.set(cutCount, slots)
  return slots
}

export function getStripSize(cutCount: CutCount): {
  width: number
  height: number
  slots: Rect[]
} {
  const slots = getSlots(cutCount)
  const last = slots[slots.length - 1]
  const pad = STRIP.padding
  return {
    width: STRIP.width,
    height: last.y + last.h + pad,
    slots,
  }
}
