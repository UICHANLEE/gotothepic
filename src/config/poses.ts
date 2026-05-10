import type { CutCount } from './layouts'

export type PoseItem = {
  slot: number
  label: string
  /** PoseFigure 컴포넌트용 슬롯 변형 (0~4 순환) */
  variant: number
}

const LABELS: Record<number, string[]> = {
  1: ['브이', '하트', '볼 꼬집기', '삿갓', '자유 포즈'],
  2: ['나란히', '둘이 브이', '하트', '어깨동무', '하이파이브'],
  3: ['삼각 대열', '일렬', '브이', '역삼각', '깐부'],
  4: ['2×2', '일직선', '앞뒤 줄', '점프 느낌', '다 같이 점프'],
}

export function getPosesForSession(
  headcount: number,
  cutCount: CutCount,
): PoseItem[] {
  const labels = LABELS[headcount] ?? LABELS[1]
  return Array.from({ length: cutCount }, (_, slot) => ({
    slot,
    label: labels[slot % labels.length] ?? `컷 ${slot + 1}`,
    variant: slot % 5,
  }))
}

export const HEADCOUNT_OPTIONS = [1, 2, 3, 4] as const
