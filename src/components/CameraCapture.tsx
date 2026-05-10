import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { SEGMENT_DURATION_MS } from '../config/capture'
import type { CutCount } from '../config/layouts'
import { getPosesForSession } from '../config/poses'
import { pickVideoMimeType } from '../lib/stripVideo'
import { PoseFigure } from './PoseFigure'
import './CameraCapture.css'

type Props = {
  headcount: number
  cutCount: CutCount
  onDone: (payload: { photos: string[]; videos: Blob[] }) => void
  onCancel: () => void
}

function waitVideoDimensions(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    const tick = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        resolve()
        return
      }
      requestAnimationFrame(tick)
    }
    tick()
  })
}

function recordMirroredSegment(
  video: HTMLVideoElement,
  durationMs: number,
  onTick: (remainingSec: number, progress: number) => void,
): Promise<{ jpeg: string; clip: Blob }> {
  return new Promise((resolve, reject) => {
    const w = video.videoWidth
    const h = video.videoHeight
    if (!w || !h) {
      reject(new Error('비디오가 준비되지 않았습니다.'))
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      reject(new Error('캔버스를 만들 수 없습니다.'))
      return
    }

    const stream = canvas.captureStream(30)
    const mime = pickVideoMimeType()
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 2_800_000,
    })
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data)
    }

    let lastJpeg = ''
    let raf = 0
    const start = performance.now()

    const tick = () => {
      const elapsed = performance.now() - start
      const progress = Math.min(1, elapsed / durationMs)
      const remainMs = Math.max(0, durationMs - elapsed)
      onTick(Math.ceil(remainMs / 1000), progress)

      ctx.save()
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(video, 0, 0, w, h)
      ctx.restore()
      lastJpeg = canvas.toDataURL('image/jpeg', 0.92)

      if (remainMs <= 0) {
        cancelAnimationFrame(raf)
        rec.stop()
        return
      }
      raf = requestAnimationFrame(tick)
    }

    rec.onstop = () => {
      const type = mime.split(';')[0] || 'video/webm'
      resolve({ jpeg: lastJpeg, clip: new Blob(chunks, { type }) })
    }
    rec.onerror = () => reject(new Error('영상 녹화에 실패했습니다.'))

    try {
      rec.start(250)
      raf = requestAnimationFrame(tick)
    } catch (e) {
      reject(e instanceof Error ? e : new Error('MediaRecorder 시작 실패'))
    }
  })
}

export function CameraCapture({ headcount, cutCount, onDone, onCancel }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [streamReady, setStreamReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shotIndex, setShotIndex] = useState(0)
  const [remainSec, setRemainSec] = useState(0)
  const [progress, setProgress] = useState(0)
  const poses = getPosesForSession(headcount, cutCount)

  useEffect(() => {
    let stream: MediaStream | null = null
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        })
        const v = videoRef.current
        if (v) v.srcObject = stream
        setStreamReady(true)
      } catch {
        setError('카메라를 사용할 수 없습니다. 권한을 허용했는지 확인해 주세요.')
      }
    })()
    return () => {
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  useEffect(() => {
    if (!streamReady || error) return
    const video = videoRef.current
    if (!video) return

    let cancelled = false
    const photos: string[] = []
    const videos: Blob[] = []

    ;(async () => {
      try {
        await waitVideoDimensions(video)
        await new Promise((r) => setTimeout(r, 400))
        if (cancelled) return

        for (let i = 0; i < cutCount; i++) {
          if (cancelled) return
          setShotIndex(i)
          setProgress(0)
          setRemainSec(Math.ceil(SEGMENT_DURATION_MS / 1000))

          const { jpeg, clip } = await recordMirroredSegment(
            video,
            SEGMENT_DURATION_MS,
            (sec, prog) => {
              setRemainSec(sec)
              setProgress(prog)
            },
          )
          photos.push(jpeg)
          videos.push(clip)
          await new Promise((r) => setTimeout(r, 200))
        }

        if (!cancelled) onDone({ photos, videos })
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : '촬영 중 오류가 났습니다.')
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [streamReady, error, cutCount, onDone])

  const currentPose = poses[Math.min(shotIndex, cutCount - 1)]

  return (
    <div className="capture">
      <div className="capture__top">
        <span className="capture__badge">
          컷 {Math.min(shotIndex + 1, cutCount)} / {cutCount}
        </span>
        <button type="button" className="capture__cancel" onClick={onCancel}>
          취소
        </button>
      </div>

      {error ? (
        <p className="capture__error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="capture__stage">
        <video
          ref={videoRef}
          className="capture__video"
          autoPlay
          playsInline
          muted
        />
        {currentPose ? (
          <div className="capture__poseHint" aria-hidden>
            <PoseFigure headcount={headcount} variant={currentPose.variant} />
          </div>
        ) : null}
        {streamReady && !error ? (
          <div className="capture__hud" aria-live="polite">
            <div
              className="capture__ring"
              style={
                {
                  ['--p' as string]: `${progress * 360}deg`,
                } as CSSProperties
              }
            />
            <span className="capture__sec">{remainSec}</span>
            <span className="capture__secLabel">초</span>
          </div>
        ) : null}
      </div>

      <p className="capture__hint">
        {currentPose
          ? `${currentPose.label} · 각 컷 ${SEGMENT_DURATION_MS / 1000}초 동안 녹화 중`
          : ''}
      </p>
    </div>
  )
}
