/** 최종 스트립 PNG/영상에 적용되는 프레임 스타일 (포토부스·MZ 인싸 감성 키워드 기반) */

export type StripFrameId =
  | 'studio'
  | 'film'
  | 'pastel'
  | 'midnight'
  | 'sakura'

export type StripFrameMeta = {
  id: StripFrameId
  label: string
  description: string
}

export const STRIP_FRAME_LIST: StripFrameMeta[] = [
  {
    id: 'studio',
    label: '클린 인싸',
    description: '미니멀 화이트·밝은 그레이 (인스타 감성)',
  },
  {
    id: 'film',
    label: '필카 코어',
    description: '필름 스트립·그레인·웜 블랙 (필카·수템 무드)',
  },
  {
    id: 'pastel',
    label: '피치 퍼즈',
    description: '피치·라벤더 파스텔 (2020s 부스 시그니처)',
  },
  {
    id: 'midnight',
    label: '클럽 네온',
    description: '딥 네이비 + 시안·마젠타 네온 악센트',
  },
  {
    id: 'sakura',
    label: 'Y2K 키치',
    description: '핑크 글리터·키치 그라데이션 (Y2K 리바이벌)',
  },
]

export const DEFAULT_STRIP_FRAME: StripFrameId = 'studio'

export function isStripFrameId(v: string): v is StripFrameId {
  return STRIP_FRAME_LIST.some((f) => f.id === v)
}
