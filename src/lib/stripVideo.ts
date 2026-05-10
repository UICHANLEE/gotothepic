import { SEGMENT_DURATION_MS } from '../config/capture'
import type { CutCount } from '../config/layouts'
import type { StripFrameId } from '../config/stripFrames'
import {
  drawCover,
  drawPhotoMat,
  drawSlotFinish,
  drawStripBackdrop,
  getPhotoAperture,
  getStripSize,
} from './stripCanvasDraw'

function loadVideo(blob: Blob): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video')
    v.muted = true
    v.playsInline = true
    v.setAttribute('playsinline', 'true')
    const url = URL.createObjectURL(blob)
    v.src = url
    v.addEventListener('loadeddata', () => resolve(v), { once: true })
    v.addEventListener(
      'error',
      () => {
        URL.revokeObjectURL(url)
        reject(new Error('영상을 불러오지 못했습니다.'))
      },
      { once: true },
    )
  })
}

function revokeVideo(v: HTMLVideoElement) {
  const u = v.src
  v.pause()
  v.removeAttribute('src')
  v.load()
  if (u.startsWith('blob:')) URL.revokeObjectURL(u)
}

export function pickVideoMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ]
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c)) return c
  }
  return 'video/webm'
}

/**
 * 컷별 8초 클립을 같은 타임라인(0~8초)에 맞춰 세로 스트립으로 그린 영상.
 * 녹화 길이와 동일하게 8초짜리로 출력합니다.
 */
export async function composeStripVideoFromBlobs(
  blobs: Blob[],
  cutCount: CutCount,
  frame: StripFrameId,
): Promise<Blob | null> {
  if (blobs.length !== cutCount || cutCount < 2) return null

  const { width, height, slots } = getStripSize(cutCount)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const videos = await Promise.all(blobs.map((b) => loadVideo(b)))

  const stream = canvas.captureStream(30)
  const mime = pickVideoMimeType()
  const recorder = new MediaRecorder(stream, {
    mimeType: mime,
    videoBitsPerSecond: 2_800_000,
  })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }

  try {
    for (const v of videos) {
      v.currentTime = 0
    }
    await Promise.all(
      videos.map((v) =>
        v.play().catch(() => {
          /* 일부 브라우저 자동재생 정책 */
        }),
      ),
    )

    await new Promise<void>((resolve, reject) => {
      let raf = 0
      recorder.onstop = () => resolve()
      recorder.onerror = () => reject(new Error('합성 녹화 실패'))
      try {
        recorder.start(250)
      } catch (e) {
        reject(e instanceof Error ? e : new Error('MediaRecorder'))
        return
      }
      const t0 = performance.now()

      const tick = () => {
        const elapsed = performance.now() - t0
        drawStripBackdrop(ctx, width, height, frame)
        for (let i = 0; i < cutCount; i++) {
          const slot = slots[i]
          drawPhotoMat(ctx, slot, frame)
          drawCover(ctx, videos[i], getPhotoAperture(slot))
          drawSlotFinish(ctx, slot, cutCount, i, frame)
        }
        if (elapsed >= SEGMENT_DURATION_MS) {
          cancelAnimationFrame(raf)
          recorder.stop()
          return
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    })
  } finally {
    videos.forEach(revokeVideo)
  }

  const base = mime.split(';')[0] || 'video/webm'
  return new Blob(chunks, { type: base })
}
