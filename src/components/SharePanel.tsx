import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './SharePanel.css'

type Props = {
  imageBlob: Blob
  videoBlob: Blob | null
  onRestart: () => void
}

function videoFileName(blob: Blob): string {
  const t = blob.type?.split(';')[0] ?? ''
  if (t === 'video/mp4') return `fourcut-video-${Date.now()}.mp4`
  return `fourcut-video-${Date.now()}.webm`
}

export function SharePanel({ imageBlob, videoBlob, onRestart }: Props) {
  const [imageQr, setImageQr] = useState<string | null>(null)
  const [videoQr, setVideoQr] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [videoErr, setVideoErr] = useState<string | null>(null)
  const [uploadSkipped, setUploadSkipped] = useState(false)

  const canPickSave =
    typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function'

  useEffect(() => {
    let cancelled = false
    const api = import.meta.env.VITE_UPLOAD_API?.replace(/\/$/, '') ?? ''

    ;(async () => {
      if (!api) {
        setUploadSkipped(true)
        setLoading(false)
        return
      }

      try {
        const fdImg = new FormData()
        fdImg.append('image', imageBlob, 'fourcut.png')
        const resImg = await fetch(`${api}/upload`, { method: 'POST', body: fdImg })
        const dataImg = (await resImg.json().catch(() => ({}))) as {
          url?: string
          error?: string
        }
        if (!resImg.ok) throw new Error(dataImg.error || `사진 업로드 실패 (${resImg.status})`)
        if (!dataImg.url) throw new Error('사진 URL이 없습니다.')
        if (cancelled) return
        setImageUrl(dataImg.url)
        setImageQr(
          await QRCode.toDataURL(dataImg.url, {
            width: 200,
            margin: 1,
            color: { dark: '#0f0a1a', light: '#ffffff' },
          }),
        )
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : '사진 업로드 오류')
        }
      }

      if (videoBlob && videoBlob.size > 0) {
        try {
          const baseType =
            videoBlob.type && videoBlob.type.startsWith('video/')
              ? (videoBlob.type.split(';')[0] ?? 'video/webm')
              : 'video/webm'
          const vName = baseType === 'video/mp4' ? 'fourcut.mp4' : 'fourcut.webm'
          const body = new Blob([videoBlob], { type: baseType })

          const fdV = new FormData()
          fdV.append('video', body, vName)
          const resV = await fetch(`${api}/upload`, {
            method: 'POST',
            body: fdV,
          })
          const dataV = (await resV.json().catch(() => ({}))) as {
            url?: string
            error?: string
          }
          if (!resV.ok) throw new Error(dataV.error || `영상 업로드 실패 (${resV.status})`)
          if (!dataV.url) throw new Error('영상 URL이 없습니다.')
          if (cancelled) return
          setVideoUrl(dataV.url)
          setVideoQr(
            await QRCode.toDataURL(dataV.url, {
              width: 200,
              margin: 1,
              color: { dark: '#4c1d95', light: '#faf5ff' },
            }),
          )
        } catch (e) {
          if (!cancelled) {
            setVideoErr(e instanceof Error ? e.message : '영상 업로드 오류')
          }
        }
      } else if (!cancelled) {
        setVideoErr('이 브라우저에서 영상 합성이 지원되지 않거나 녹화에 실패했습니다.')
      }

      if (!cancelled) setLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [imageBlob, videoBlob])

  const downloadImage = () => {
    const a = document.createElement('a')
    const u = URL.createObjectURL(imageBlob)
    a.href = u
    a.download = `fourcut-photo-${Date.now()}.png`
    a.click()
    URL.revokeObjectURL(u)
  }

  const downloadVideo = () => {
    if (!videoBlob) return
    const a = document.createElement('a')
    const u = URL.createObjectURL(videoBlob)
    a.href = u
    a.download = videoFileName(videoBlob)
    a.click()
    URL.revokeObjectURL(u)
  }

  const saveImagePickFolder = async () => {
    const pick = window.showSaveFilePicker
    if (!canPickSave || !pick) {
      downloadImage()
      return
    }
    try {
      const handle = await pick({
        suggestedName: `fourcut-photo-${Date.now()}.png`,
        types: [
          {
            description: 'PNG 이미지',
            accept: { 'image/png': ['.png'] },
          },
        ],
      })
      const writable = await handle.createWritable()
      await writable.write(imageBlob)
      await writable.close()
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
      downloadImage()
    }
  }

  const saveVideoPickFolder = async () => {
    if (!videoBlob || videoBlob.size === 0) return
    const pick = window.showSaveFilePicker
    if (!canPickSave || !pick) {
      downloadVideo()
      return
    }
    const name = videoFileName(videoBlob)
    const baseType =
      videoBlob.type && videoBlob.type.startsWith('video/')
        ? (videoBlob.type.split(';')[0] ?? 'video/webm')
        : 'video/webm'
    const videoTypes: { description: string; accept: Record<string, string[]> } =
      baseType === 'video/mp4'
        ? { description: 'MP4', accept: { 'video/mp4': ['.mp4'] } }
        : { description: 'WebM', accept: { 'video/webm': ['.webm'] } }
    try {
      const handle = await pick({
        suggestedName: name,
        types: [videoTypes],
      })
      const writable = await handle.createWritable()
      await writable.write(videoBlob)
      await writable.close()
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
      downloadVideo()
    }
  }

  const tryShareImage = async () => {
    const file = new File([imageBlob], 'fourcut.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: '네컷 사진' })
      } catch {
        /* noop */
      }
    }
  }

  return (
    <section className="share" aria-labelledby="share-title">
      <div className="share__inner">
        <h2 id="share-title" className="share__title">
          저장 · 공유
        </h2>

        {loading && !uploadSkipped ? <p className="share__status">QR 준비 중…</p> : null}

        {uploadSkipped ? (
          <p className="share__localNote" role="status">
            업로드 서버 없이 <strong>이 기기에만</strong> 저장합니다. 데스크톱 Chrome/Edge에서는
            위쪽 버튼으로 저장 위치를 고를 수 있어요.
          </p>
        ) : null}

        {err ? (
          <p className="share__error" role="alert">
            {err}
          </p>
        ) : null}

        <div className="share__dual">
          <div className="share__card">
            <h3 className="share__cardTitle">사진</h3>
            {imageUrl ? (
              <a className="share__link" href={imageUrl} target="_blank" rel="noreferrer">
                링크 열기
              </a>
            ) : null}
            {imageQr ? (
              <div className="share__qrWrap">
                <img
                  className="share__qrImg"
                  src={imageQr}
                  alt="사진용 QR"
                  width={200}
                  height={200}
                />
              </div>
            ) : uploadSkipped ? (
              <p className="share__muted">QR은 서버 업로드 연결 시 표시됩니다.</p>
            ) : !loading ? (
              <p className="share__muted">사진 QR을 만들 수 없습니다.</p>
            ) : null}
          </div>

          <div className="share__card">
            <h3 className="share__cardTitle">영상</h3>
            {videoErr ? (
              <p className="share__videoWarn" role="status">
                {videoErr}
              </p>
            ) : null}
            {videoUrl ? (
              <a className="share__link" href={videoUrl} target="_blank" rel="noreferrer">
                링크 열기
              </a>
            ) : null}
            {videoQr ? (
              <div className="share__qrWrap share__qrWrap--video">
                <img
                  className="share__qrImg"
                  src={videoQr}
                  alt="영상용 QR"
                  width={200}
                  height={200}
                />
              </div>
            ) : uploadSkipped && !videoErr ? (
              <p className="share__muted">QR은 서버 업로드 연결 시 표시됩니다.</p>
            ) : !loading && !videoErr && !uploadSkipped ? (
              <p className="share__muted">영상 QR 없음</p>
            ) : null}
          </div>
        </div>

        <div className="share__actions">
          <button type="button" className="btn btn--primary" onClick={saveImagePickFolder}>
            {canPickSave ? '사진 — 다른 이름으로 저장…' : '사진 — 저장 (다운로드)'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={saveVideoPickFolder}
            disabled={!videoBlob || videoBlob.size === 0}
          >
            {canPickSave ? '영상 — 다른 이름으로 저장…' : '영상 — 저장 (다운로드)'}
          </button>
          {canPickSave ? (
            <p className="share__hint">
              데스크톱: 위 버튼에서 폴더와 파일 이름을 고를 수 있어요. (Chrome · Edge)
            </p>
          ) : (
            <p className="share__hint">
              <strong>모바일</strong>: 아래 <strong>빠른 저장</strong> 또는 <strong>사진 공유 시트</strong>를
              사용하세요. QR은 다른 기기에서 같은 링크를 열 때 유용합니다.
            </p>
          )}
          <button type="button" className="btn btn--ghost" onClick={downloadImage}>
            사진 빠른 저장 (다운로드)
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={downloadVideo}
            disabled={!videoBlob || videoBlob.size === 0}
          >
            영상 빠른 저장 (다운로드)
          </button>
          {typeof navigator !== 'undefined' && 'share' in navigator ? (
            <button type="button" className="btn btn--ghost" onClick={tryShareImage}>
              사진 공유 시트
            </button>
          ) : null}
          <button type="button" className="btn btn--cta" onClick={onRestart}>
            처음으로
          </button>
        </div>
      </div>
    </section>
  )
}
