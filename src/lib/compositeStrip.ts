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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'))
    img.src = src
  })
}

export async function compositeStripFromDataUrls(
  shots: string[],
  cutCount: CutCount,
  frame: StripFrameId,
): Promise<Blob> {
  if (shots.length !== cutCount) {
    throw new Error(`컷 수(${cutCount})와 사진 장수(${shots.length})가 맞지 않습니다.`)
  }
  const { width, height, slots } = getStripSize(cutCount)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('캔버스를 만들 수 없습니다.')

  drawStripBackdrop(ctx, width, height, frame)

  const images = await Promise.all(shots.map((s) => loadImage(s)))

  for (let i = 0; i < cutCount; i++) {
    const r = slots[i]
    drawPhotoMat(ctx, r, frame)
    drawCover(ctx, images[i], getPhotoAperture(r))
    drawSlotFinish(ctx, r, cutCount, i, frame)
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG 변환에 실패했습니다.'))),
      'image/png',
    )
  })
}
