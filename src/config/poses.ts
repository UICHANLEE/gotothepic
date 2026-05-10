import type { CutCount } from './layouts'

export type PoseItem = {
  slot: number
  label: string
  /** PoseFigure 컴포넌트용 슬롯 변형 (0~4 순환) */
  variant: number
}

/**
 * 포즈 라벨: 포토부스·MZ 셀카 트렌드(레이피스, 리본 하트, 콩순이 볼, 합동 하트, 하이앵글 등)를 반영했습니다.
 */
const LABELS: Record<number, string[]> = {
  1: [
    '레이피스(거꾸로 브이)',
    '손가락 하트',
    '리본 하트',
    '콩순이 볼(주먹 볼)',
    '하이앵글 + 브이',
  ],
  2: [
    '합동 손하트',
    '볼 맞대기·브이',
    '한 명만 레이피스',
    '어깨동무 하트',
    '둘 다 턱 괴기',
  ],
  3: [
    '삼각 대열 레이피스',
    '가운데 리본 하트',
    '일렬 볼콕',
    '앞줄 쪼그림 + 뒷줄 브이',
    '삼각 합동 하트',
  ],
  4: [
    '2×2 전원 브이',
    '앞뒤 두 줄',
    '한 명만 폭주기니(활짝)',
    '일직선 콩순이 볼',
    '다 같이 손가락 하트',
  ],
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
