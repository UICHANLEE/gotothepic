import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import './SharePanel.css'

type Props = {
  imageBlob: Blob
  videoBlob: Blob | null
  onRestart: () => void
}

export function SharePanel({ imageBlob, videoBlob, onRestart }: Props) {
  const [imageQr, setImageQr] = useState<string | null>(null)
  const [videoQr, setVideoQr] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [videoErr, setVideoErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const api = import.meta.env.VITE_UPLOAD_API?.replace(/\/$/, '') ?? ''

    ;(async () => {
      if (!api) {
        setErr(
          '업로드 서버 주소가 없습니다. .env에 VITE_UPLOAD_API를 설정하거나 파일 저장을 이용해 주세요.',
        )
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
    a.download = `fourcut-video-${Date.now()}.webm`
    a.click()
    URL.revokeObjectURL(u)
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
      <h2 id="share-title" className="share__title">
        저장 · 공유
      </h2>

      {loading ? <p className="share__status">QR 준비 중…</p> : null}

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
              <img src={imageQr} alt="사진용 QR" width={200} height={200} />
            </div>
          ) : (
            <p className="share__muted">사진 QR을 만들 수 없습니다.</p>
          )}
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
              <img src={videoQr} alt="영상용 QR" width={200} height={200} />
            </div>
          ) : !loading && !videoErr ? (
            <p className="share__muted">영상 QR 없음</p>
          ) : null}
        </div>
      </div>

      <div className="share__actions">
        <button type="button" className="btn btn--ghost" onClick={downloadImage}>
          사진 저장 (PNG)
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={downloadVideo}
          disabled={!videoBlob || videoBlob.size === 0}
        >
          영상 저장 (WebM)
        </button>
        {typeof navigator !== 'undefined' && 'share' in navigator ? (
          <button type="button" className="btn btn--ghost" onClick={tryShareImage}>
            사진 공유 시트
          </button>
        ) : null}
        <button type="button" className="btn btn--primary" onClick={onRestart}>
          처음으로
        </button>
      </div>
    </section>
  )
}
