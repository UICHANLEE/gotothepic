import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { SessionSetup } from './components/SessionSetup'
import { PoseFrameOverlay } from './components/PoseFrameOverlay'
import { CameraCapture } from './components/CameraCapture'
import { SharePanel } from './components/SharePanel'
import type { CutCount } from './config/layouts'
import { compositeStripFromDataUrls } from './lib/compositeStrip'
import { composeStripVideoFromBlobs } from './lib/stripVideo'
import { useObjectUrl } from './hooks/useObjectUrl'

type Step = 'pick' | 'guide' | 'shoot' | 'review' | 'share'

function App() {
  const [step, setStep] = useState<Step>('pick')
  const [headcount, setHeadcount] = useState(2)
  const [cutCount, setCutCount] = useState<CutCount>(4)
  const [shots, setShots] = useState<string[]>([])
  const [videoSegments, setVideoSegments] = useState<Blob[]>([])
  const [reviewBlob, setReviewBlob] = useState<Blob | null>(null)
  const [sharePhotoBlob, setSharePhotoBlob] = useState<Blob | null>(null)
  const [shareVideoBlob, setShareVideoBlob] = useState<Blob | null>(null)
  const [sharePreparing, setSharePreparing] = useState(false)
  const previewUrl = useObjectUrl(reviewBlob)

  useEffect(() => {
    if (step !== 'review' || shots.length !== cutCount) return
    let cancelled = false
    ;(async () => {
      try {
        const b = await compositeStripFromDataUrls(shots, cutCount)
        if (!cancelled) setReviewBlob(b)
      } catch {
        if (!cancelled) setReviewBlob(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [step, shots, cutCount])

  const requestFs = () => {
    document.documentElement.requestFullscreen?.().catch(() => {})
  }

  const restart = () => {
    setStep('pick')
    setShots([])
    setVideoSegments([])
    setReviewBlob(null)
    setSharePhotoBlob(null)
    setShareVideoBlob(null)
    setSharePreparing(false)
  }

  const onSessionReady = (h: number, c: CutCount) => {
    setHeadcount(h)
    setCutCount(c)
    setStep('guide')
  }

  const onStartShoot = () => setStep('shoot')

  const onCaptureDone = useCallback((payload: { photos: string[]; videos: Blob[] }) => {
    setReviewBlob(null)
    setShots(payload.photos)
    setVideoSegments(payload.videos)
    setStep('review')
  }, [])

  const onCaptureCancel = () => setStep('guide')

  const onConfirmReview = async () => {
    if (!reviewBlob) return
    setSharePreparing(true)
    const vid = await composeStripVideoFromBlobs(videoSegments, cutCount).catch(
      () => null,
    )
    setSharePhotoBlob(reviewBlob)
    setShareVideoBlob(vid)
    setSharePreparing(false)
    setStep('share')
  }

  const onRetake = () => {
    setShots([])
    setVideoSegments([])
    setReviewBlob(null)
    setStep('shoot')
  }

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brandRow">
          <span className="app__logoDot" aria-hidden />
          <h1 className="app__brand">네컷 부스</h1>
        </div>
        <button type="button" className="app__fs" onClick={requestFs}>
          전체 화면
        </button>
      </header>

      <main className="app__main">
        {step === 'pick' ? <SessionSetup onReady={onSessionReady} /> : null}

        {step === 'guide' ? (
          <div className="app__stack">
            <PoseFrameOverlay
              headcount={headcount}
              cutCount={cutCount}
              caption="실루엣을 참고해 포즈를 잡은 뒤 촬영을 시작하세요. 컷마다 8초간 녹화됩니다."
            />
            <div className="app__row">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setStep('pick')}
              >
                뒤로
              </button>
              <button type="button" className="btn btn--primary" onClick={onStartShoot}>
                촬영 시작
              </button>
            </div>
          </div>
        ) : null}

        {step === 'shoot' ? (
          <CameraCapture
            headcount={headcount}
            cutCount={cutCount}
            onDone={onCaptureDone}
            onCancel={onCaptureCancel}
          />
        ) : null}

        {step === 'review' ? (
          <section className="review" aria-labelledby="review-title">
            <h2 id="review-title" className="review__title">
              미리보기
            </h2>
            {sharePreparing ? (
              <p className="review__loading">영상 합성 중… 잠시만요.</p>
            ) : null}
            {!previewUrl && !sharePreparing ? (
              <p className="review__loading">사진 합성 중…</p>
            ) : null}
            {previewUrl ? (
              <img src={previewUrl} alt="네컷 미리보기" className="review__img" />
            ) : null}
            <div className="app__row">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onRetake}
                disabled={sharePreparing}
              >
                다시 찍기
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={onConfirmReview}
                disabled={!reviewBlob || sharePreparing}
              >
                완성 · QR 받기
              </button>
            </div>
          </section>
        ) : null}

        {step === 'share' && sharePhotoBlob ? (
          <SharePanel
            imageBlob={sharePhotoBlob}
            videoBlob={shareVideoBlob}
            onRestart={restart}
          />
        ) : null}
      </main>
    </div>
  )
}

export default App
