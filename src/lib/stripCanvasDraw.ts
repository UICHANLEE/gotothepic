import { getStripSize, STRIP, type CutCount, type Rect } from '../config/layouts'

/** 사진·영상이 들어가는 “창” 안쪽 여백 (매트 두께) */
const PHOTO_INSET = 13

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

export function getPhotoAperture(r: Rect): Rect {
  const i = PHOTO_INSET
  return {
    x: r.x + i,
    y: r.y + i,
    w: r.w - 2 * i,
    h: r.h - 2 * i,
  }
}

function apertureClipRadius() {
  return Math.max(8, STRIP.slotRadius - 6)
}

/** 인쇄용지·필름 스트립 느낌의 은은한 배경 */
export function drawStripBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const bg = ctx.createLinearGradient(0, 0, width * 0.9, height * 1.05)
  bg.addColorStop(0, '#fbf9ff')
  bg.addColorStop(0.22, '#f5f3ff')
  bg.addColorStop(0.5, '#f0fafc')
  bg.addColorStop(0.78, '#f6fffa')
  bg.addColorStop(1, '#faf8f5')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  const grain = ctx.createLinearGradient(0, 0, width, height)
  grain.addColorStop(0, 'rgba(255,255,255,0.11)')
  grain.addColorStop(0.5, 'rgba(148,163,184,0.04)')
  grain.addColorStop(1, 'rgba(255,255,255,0.08)')
  ctx.fillStyle = grain
  ctx.fillRect(0, 0, width, height)

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.12,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78,
  )
  vignette.addColorStop(0, 'rgba(255,255,255,0)')
  vignette.addColorStop(1, 'rgba(71, 85, 105, 0.07)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)
}

/** 폴라로이드형 흰 매트 + 부유감 그림자 */
export function drawPhotoMat(ctx: CanvasRenderingContext2D, r: Rect) {
  ctx.save()
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)'
  ctx.shadowBlur = 26
  ctx.shadowOffsetY = 9

  const mat = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
  mat.addColorStop(0, '#fffffe')
  mat.addColorStop(0.45, '#f7f6f4')
  mat.addColorStop(1, '#eceae6')
  ctx.fillStyle = mat
  roundRect(ctx, r.x, r.y, r.w, r.h, STRIP.slotRadius + 1)
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)'
  ctx.lineWidth = 1
  roundRect(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, STRIP.slotRadius + 0.5)
  ctx.stroke()
  ctx.restore()
}

export function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  r: Rect,
) {
  let nw: number
  let nh: number
  if (source instanceof HTMLVideoElement) {
    nw = source.videoWidth
    nh = source.videoHeight
    if (!nw || !nh) return
  } else if (source instanceof HTMLImageElement) {
    nw = source.naturalWidth || source.width
    nh = source.naturalHeight || source.height
  } else if (source instanceof ImageBitmap) {
    nw = source.width
    nh = source.height
  } else {
    return
  }

  const ir = nw / nh
  const rr = r.w / r.h
  let sx = 0
  let sy = 0
  let sw = nw
  let sh = nh
  if (ir > rr) {
    sw = sh * rr
    sx = (nw - sw) / 2
  } else {
    sh = sw / rr
    sy = (nh - sh) / 2
  }

  const clipR = apertureClipRadius()
  ctx.save()
  ctx.beginPath()
  roundRect(ctx, r.x, r.y, r.w, r.h, clipR)
  ctx.clip()
  ctx.drawImage(source, sx, sy, sw, sh, r.x, r.y, r.w, r.h)
  ctx.restore()
}

/** 매트 가장자리 + 액자 림 + 유리 하이라이트 */
export function drawSlotDecor(
  ctx: CanvasRenderingContext2D,
  mat: Rect,
  aperture: Rect,
  cutCount: CutCount,
  index: number,
) {
  const clipR = apertureClipRadius()
  ctx.save()

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)'
  ctx.lineWidth = 1
  roundRect(ctx, aperture.x + 0.5, aperture.y + 0.5, aperture.w - 1, aperture.h - 1, clipR - 0.5)
  ctx.stroke()

  const hue = (index / Math.max(1, cutCount - 1)) * 0.55
  const rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
  rim.addColorStop(0, `hsla(${252 + hue * 35}, 58%, 52%, 0.42)`)
  rim.addColorStop(0.5, `hsla(${210 + hue * 25}, 48%, 48%, 0.32)`)
  rim.addColorStop(1, `hsla(${285 + hue * 20}, 52%, 54%, 0.38)`)
  ctx.strokeStyle = rim
  ctx.lineWidth = 2.25
  roundRect(ctx, aperture.x, aperture.y, aperture.w, aperture.h, clipR)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.42)'
  ctx.lineWidth = 1
  roundRect(ctx, aperture.x + 1.5, aperture.y + 1.5, aperture.w - 3, aperture.h - 3, clipR - 1.5)
  ctx.stroke()

  const gloss = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x, aperture.y + aperture.h * 0.35)
  gloss.addColorStop(0, 'rgba(255,255,255,0.5)')
  gloss.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = gloss
  ctx.lineWidth = 2.5
  ctx.beginPath()
  const gy = aperture.y + Math.max(5, clipR * 0.45)
  ctx.moveTo(aperture.x + clipR * 1.2, gy)
  ctx.lineTo(aperture.x + aperture.w - clipR * 1.2, gy)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 0.75
  roundRect(ctx, mat.x + 2.5, mat.y + 2.5, mat.w - 5, mat.h - 5, STRIP.slotRadius - 1)
  ctx.stroke()

  ctx.restore()
}

export function drawSlotChrome(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  cutCount: CutCount,
  index: number,
) {
  const a = getPhotoAperture(r)
  drawSlotDecor(ctx, r, a, cutCount, index)
}

export function drawSlotFinish(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  cutCount: CutCount,
  index: number,
) {
  const a = getPhotoAperture(r)
  drawSlotDecor(ctx, r, a, cutCount, index)
}

export { getStripSize, type CutCount, type Rect }
