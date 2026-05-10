import type { StripFrameId } from '../config/stripFrames'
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

function drawFilmPerforations(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const holeR = 3.8
  const step = 38
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  for (let y = 28; y < height - 20; y += step) {
    ctx.beginPath()
    ctx.arc(13, y, holeR, 0, Math.PI * 2)
    ctx.arc(width - 13, y, holeR, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawStripBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: StripFrameId,
) {
  switch (frame) {
    case 'film': {
      const g = ctx.createLinearGradient(0, 0, width * 0.5, height)
      g.addColorStop(0, '#252428')
      g.addColorStop(0.5, '#1c1b1f')
      g.addColorStop(1, '#121114')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = 'rgba(255,255,255,0.04)'
      ctx.fillRect(0, 0, width, height)
      drawFilmPerforations(ctx, width, height)
      break
    }
    case 'pastel': {
      const bg = ctx.createLinearGradient(0, 0, width, height * 1.08)
      bg.addColorStop(0, '#fff7ed')
      bg.addColorStop(0.3, '#ffedd5')
      bg.addColorStop(0.55, '#fce7f3')
      bg.addColorStop(0.78, '#f5d0fe')
      bg.addColorStop(1, '#e0f2fe')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
      const v = ctx.createRadialGradient(
        width / 2,
        height * 0.35,
        width * 0.08,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.65,
      )
      v.addColorStop(0, 'rgba(255,255,255,0.25)')
      v.addColorStop(1, 'rgba(244, 114, 182, 0.06)')
      ctx.fillStyle = v
      ctx.fillRect(0, 0, width, height)
      break
    }
    case 'midnight': {
      const bg = ctx.createLinearGradient(0, 0, width * 0.85, height * 1.1)
      bg.addColorStop(0, '#070b14')
      bg.addColorStop(0.4, '#0d1428')
      bg.addColorStop(1, '#04060c')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
      const cyan = ctx.createRadialGradient(
        width * 0.15,
        height * 0.88,
        0,
        width * 0.2,
        height * 0.85,
        width * 0.55,
      )
      cyan.addColorStop(0, 'rgba(34, 211, 238, 0.22)')
      cyan.addColorStop(1, 'rgba(34, 211, 238, 0)')
      ctx.fillStyle = cyan
      ctx.fillRect(0, 0, width, height)
      const magenta = ctx.createRadialGradient(
        width * 0.88,
        height * 0.15,
        0,
        width * 0.85,
        height * 0.2,
        width * 0.5,
      )
      magenta.addColorStop(0, 'rgba(244, 114, 182, 0.2)')
      magenta.addColorStop(1, 'rgba(244, 114, 182, 0)')
      ctx.fillStyle = magenta
      ctx.fillRect(0, 0, width, height)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)'
      ctx.fillRect(0, 0, width, height)
      break
    }
    case 'sakura': {
      const bg = ctx.createLinearGradient(0, 0, width * 1.05, height * 1.02)
      bg.addColorStop(0, '#ffe4f3')
      bg.addColorStop(0.35, '#fbcfe8')
      bg.addColorStop(0.55, '#f5d0fe')
      bg.addColorStop(0.8, '#fce7f3')
      bg.addColorStop(1, '#fef9c3')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
      const hot = ctx.createRadialGradient(
        width * 0.85,
        height * 0.92,
        0,
        width * 0.75,
        height * 0.8,
        width * 0.45,
      )
      hot.addColorStop(0, 'rgba(236, 72, 153, 0.2)')
      hot.addColorStop(1, 'rgba(236, 72, 153, 0)')
      ctx.fillStyle = hot
      ctx.fillRect(0, 0, width, height)
      const ice = ctx.createRadialGradient(
        width * 0.08,
        height * 0.08,
        0,
        width * 0.15,
        height * 0.12,
        width * 0.35,
      )
      ice.addColorStop(0, 'rgba(167, 243, 208, 0.18)')
      ice.addColorStop(1, 'rgba(167, 243, 208, 0)')
      ctx.fillStyle = ice
      ctx.fillRect(0, 0, width, height)
      break
    }
    default: {
      const bg = ctx.createLinearGradient(0, 0, width * 0.92, height * 1.04)
      bg.addColorStop(0, '#fafafa')
      bg.addColorStop(0.35, '#f4f4f5')
      bg.addColorStop(0.65, '#f1f5f9')
      bg.addColorStop(1, '#fafaf9')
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
  }
}

export function drawPhotoMat(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  frame: StripFrameId,
) {
  ctx.save()

  let shadow = 'rgba(15, 23, 42, 0.14)'
  let g0 = '#fffffe'
  let g1 = '#f7f6f4'
  let g2 = '#eceae6'
  let border = 'rgba(15, 23, 42, 0.06)'

  switch (frame) {
    case 'film':
      shadow = 'rgba(0,0,0,0.45)'
      g0 = '#f7f2ea'
      g1 = '#ebe4d8'
      g2 = '#dfd6c8'
      border = 'rgba(40, 35, 30, 0.12)'
      break
    case 'pastel':
      shadow = 'rgba(147, 51, 234, 0.12)'
      g0 = '#ffffff'
      g1 = '#faf5ff'
      g2 = '#f3e8ff'
      border = 'rgba(147, 51, 234, 0.08)'
      break
    case 'midnight':
      shadow = 'rgba(0,0,0,0.55)'
      g0 = '#f4f6fa'
      g1 = '#e8eaef'
      g2 = '#dce0e8'
      border = 'rgba(30, 41, 59, 0.14)'
      break
    case 'sakura':
      shadow = 'rgba(190, 24, 93, 0.14)'
      g0 = '#fffafb'
      g1 = '#fff1f2'
      g2 = '#fce7f3'
      border = 'rgba(190, 24, 93, 0.1)'
      break
    default:
      break
  }

  ctx.shadowColor = shadow
  ctx.shadowBlur = frame === 'midnight' ? 22 : 26
  ctx.shadowOffsetY = frame === 'film' ? 11 : 9

  const mat = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
  mat.addColorStop(0, g0)
  mat.addColorStop(0.45, g1)
  mat.addColorStop(1, g2)
  ctx.fillStyle = mat
  roundRect(ctx, r.x, r.y, r.w, r.h, STRIP.slotRadius + 1)
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0
  ctx.strokeStyle = border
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

export function drawSlotDecor(
  ctx: CanvasRenderingContext2D,
  mat: Rect,
  aperture: Rect,
  cutCount: CutCount,
  index: number,
  frame: StripFrameId,
) {
  const clipR = apertureClipRadius()
  const hueShift = (index / Math.max(1, cutCount - 1)) * 0.55
  ctx.save()

  ctx.strokeStyle =
    frame === 'midnight'
      ? 'rgba(148, 163, 184, 0.22)'
      : frame === 'film'
        ? 'rgba(60, 50, 40, 0.12)'
        : 'rgba(15, 23, 42, 0.09)'
  ctx.lineWidth = 1
  roundRect(ctx, aperture.x + 0.5, aperture.y + 0.5, aperture.w - 1, aperture.h - 1, clipR - 0.5)
  ctx.stroke()

  let rim: CanvasGradient
  switch (frame) {
    case 'film': {
      rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
      rim.addColorStop(0, 'hsla(38, 42%, 42%, 0.5)')
      rim.addColorStop(1, 'hsla(28, 38%, 36%, 0.45)')
      break
    }
    case 'pastel': {
      rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
      rim.addColorStop(0, 'hsla(300, 55%, 72%, 0.4)')
      rim.addColorStop(0.5, 'hsla(330, 60%, 75%, 0.35)')
      rim.addColorStop(1, 'hsla(200, 55%, 70%, 0.38)')
      break
    }
    case 'midnight': {
      rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
      rim.addColorStop(0, 'hsla(210, 25%, 85%, 0.55)')
      rim.addColorStop(0.5, 'hsla(215, 20%, 72%, 0.4)')
      rim.addColorStop(1, 'hsla(220, 22%, 78%, 0.48)')
      break
    }
    case 'sakura': {
      rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
      rim.addColorStop(0, 'hsla(340, 65%, 72%, 0.42)')
      rim.addColorStop(0.5, 'hsla(320, 55%, 75%, 0.36)')
      rim.addColorStop(1, 'hsla(25, 70%, 78%, 0.38)')
      break
    }
    default: {
      rim = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x + aperture.w, aperture.y + aperture.h)
      rim.addColorStop(0, `hsla(${252 + hueShift * 35}, 58%, 52%, 0.42)`)
      rim.addColorStop(0.5, `hsla(${210 + hueShift * 25}, 48%, 48%, 0.32)`)
      rim.addColorStop(1, `hsla(${285 + hueShift * 20}, 52%, 54%, 0.38)`)
    }
  }
  ctx.strokeStyle = rim
  ctx.lineWidth = 2.25
  roundRect(ctx, aperture.x, aperture.y, aperture.w, aperture.h, clipR)
  ctx.stroke()

  const innerStroke =
    frame === 'midnight' ? 'rgba(226,232,240,0.35)' : 'rgba(255,255,255,0.42)'
  ctx.strokeStyle = innerStroke
  ctx.lineWidth = 1
  roundRect(ctx, aperture.x + 1.5, aperture.y + 1.5, aperture.w - 3, aperture.h - 3, clipR - 1.5)
  ctx.stroke()

  const glossTop = frame === 'film' ? 0.35 : 0.5
  const gloss = ctx.createLinearGradient(aperture.x, aperture.y, aperture.x, aperture.y + aperture.h * 0.35)
  gloss.addColorStop(0, `rgba(255,255,255,${glossTop})`)
  gloss.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.strokeStyle = gloss
  ctx.lineWidth = 2.5
  ctx.beginPath()
  const gy = aperture.y + Math.max(5, clipR * 0.45)
  ctx.moveTo(aperture.x + clipR * 1.2, gy)
  ctx.lineTo(aperture.x + aperture.w - clipR * 1.2, gy)
  ctx.stroke()

  const outerMat =
    frame === 'midnight' ? 'rgba(226,232,240,0.35)' : 'rgba(255,255,255,0.55)'
  ctx.strokeStyle = outerMat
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
  frame: StripFrameId,
) {
  const a = getPhotoAperture(r)
  drawSlotDecor(ctx, r, a, cutCount, index, frame)
}

export function drawSlotFinish(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  cutCount: CutCount,
  index: number,
  frame: StripFrameId,
) {
  const a = getPhotoAperture(r)
  drawSlotDecor(ctx, r, a, cutCount, index, frame)
}

export { getStripSize, type CutCount, type Rect }
