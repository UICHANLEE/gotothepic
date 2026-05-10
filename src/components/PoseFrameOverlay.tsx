import { getStripSize, type CutCount } from '../config/layouts'
import { getPosesForSession } from '../config/poses'
import { PoseFigure } from './PoseFigure'
import './PoseFrameOverlay.css'

type Props = {
  headcount: number
  cutCount: CutCount
  caption?: string
}

/** 가이드: N컷 미리보기 + 실루엣 포즈 */
export function PoseFrameOverlay({ headcount, cutCount, caption }: Props) {
  const poses = getPosesForSession(headcount, cutCount)
  const { width, height, slots } = getStripSize(cutCount)
  const maxW = Math.min(
    380,
    typeof window !== 'undefined' ? window.innerWidth - 40 : 380,
  )
  const scale = maxW / width

  return (
    <div className="pose-frame" aria-label="추천 포즈 가이드">
      {caption ? <p className="pose-frame__caption">{caption}</p> : null}
      <div
        className="pose-frame__strip"
        style={{
          width: width * scale,
          height: height * scale,
        }}
      >
        {slots.map((r, i) => (
          <div
            key={i}
            className="pose-frame__cell"
            style={{
              left: r.x * scale,
              top: r.y * scale,
              width: r.w * scale,
              height: r.h * scale,
            }}
          >
            <div className="pose-frame__figureWrap">
              <PoseFigure headcount={headcount} variant={poses[i].variant} />
            </div>
            <span className="pose-frame__label">{poses[i].label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
