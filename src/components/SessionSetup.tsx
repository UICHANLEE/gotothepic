import { useState } from 'react'
import { CUT_OPTIONS, type CutCount } from '../config/layouts'
import { HEADCOUNT_OPTIONS } from '../config/poses'
import './SessionSetup.css'

type Props = {
  onReady: (headcount: number, cutCount: CutCount) => void
}

export function SessionSetup({ onReady }: Props) {
  const [headcount, setHeadcount] = useState(2)
  const [cutCount, setCutCount] = useState<CutCount>(4)

  return (
    <section className="session" aria-labelledby="session-title">
      <h2 id="session-title" className="session__title">
        촬영 설정
      </h2>
      <p className="session__lead">
        인원과 컷 수를 고르면 포즈 가이드가 맞춰집니다. 컷마다 <strong>8초</strong> 동안
        영상이 녹화되고, 그 구간의 마지막 프레임이 사진 스트립에 들어갑니다.
      </p>

      <div className="session__block">
        <h3 className="session__label">인원</h3>
        <div className="session__grid session__grid--people">
          {HEADCOUNT_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              className={
                n === headcount ? 'session__pill session__pill--on' : 'session__pill'
              }
              onClick={() => setHeadcount(n)}
            >
              <span className="session__num">{n}</span>
              <span className="session__unit">명</span>
            </button>
          ))}
        </div>
      </div>

      <div className="session__block">
        <h3 className="session__label">컷 수</h3>
        <div className="session__grid session__grid--cuts">
          {CUT_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              className={
                n === cutCount ? 'session__pill session__pill--on' : 'session__pill'
              }
              onClick={() => setCutCount(n)}
            >
              <span className="session__num">{n}</span>
              <span className="session__unit">컷</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="session__cta"
        onClick={() => onReady(headcount, cutCount)}
      >
        포즈 보러 가기
      </button>
    </section>
  )
}
