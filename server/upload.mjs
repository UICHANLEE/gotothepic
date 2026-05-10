import express from 'express'
import multer from 'multer'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadDir =
  process.env.UPLOAD_DIR?.trim() ||
  path.join(__dirname, '..', 'uploads')

fs.mkdirSync(uploadDir, { recursive: true })

const uploadTtlMs =
  Number(process.env.UPLOAD_TTL_MS) > 0
    ? Number(process.env.UPLOAD_TTL_MS)
    : (Number(process.env.UPLOAD_TTL_HOURS) || 24) * 60 * 60 * 1000

const cleanupIntervalMs =
  Number(process.env.UPLOAD_CLEANUP_INTERVAL_MS) > 0
    ? Number(process.env.UPLOAD_CLEANUP_INTERVAL_MS)
    : 15 * 60 * 1000

async function cleanupExpiredUploads() {
  let entries
  try {
    entries = await fs.promises.readdir(uploadDir, { withFileTypes: true })
  } catch (e) {
    console.error('[upload] cleanup readdir:', e)
    return
  }
  const now = Date.now()
  for (const ent of entries) {
    if (!ent.isFile()) continue
    if (ent.name.startsWith('.')) continue
    const full = path.join(uploadDir, ent.name)
    try {
      const st = await fs.promises.stat(full)
      if (now - st.mtimeMs > uploadTtlMs) {
        await fs.promises.unlink(full)
        console.log('[upload] expired removed:', ent.name)
      }
    } catch {
      /* race: 이미 삭제됨 */
    }
  }
}

const app = express()
const maxVideoBytes = 180 * 1024 * 1024

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    if (file.fieldname === 'image') {
      const ext = file.mimetype === 'image/png' ? '.png' : '.jpg'
      cb(null, `${randomUUID()}${ext}`)
      return
    }
    let ext = path.extname(file.originalname || '').toLowerCase()
    if (ext !== '.webm' && ext !== '.mp4') {
      const mt = file.mimetype || ''
      ext =
        mt === 'video/mp4' ||
        mt === 'video/quicktime' ||
        mt.startsWith('video/mp4')
          ? '.mp4'
          : '.webm'
    }
    cb(null, `${randomUUID()}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: maxVideoBytes },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname !== 'image' && file.fieldname !== 'video') {
      cb(null, false)
      return
    }
    if (file.fieldname === 'image') {
      const ok =
        file.mimetype === 'image/png' || file.mimetype === 'image/jpeg'
      cb(null, ok)
      return
    }
    const mt = file.mimetype || ''
    const orig = (file.originalname || '').toLowerCase()
    const ok =
      mt.startsWith('video/') ||
      mt === 'application/octet-stream' ||
      orig.endsWith('.webm') ||
      orig.endsWith('.mp4')
    cb(null, ok)
  },
})

function unlinkOptional(filePath) {
  if (!filePath) return
  fs.unlink(filePath, () => {})
}

/** multer가 이미 저장한 뒤 검증 실패할 때 남는 파일 제거 */
function removeFiles(files) {
  for (const f of files || []) {
    unlinkOptional(f.path)
  }
}

const publicBase =
  process.env.PUBLIC_BASE_URL?.replace(/\/$/, '') || 'http://localhost:3001'

app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  }),
)

app.get('/healthz', (_req, res) => {
  res.status(200).type('text/plain').send('ok')
})

app.use('/files', express.static(uploadDir, { maxAge: '1h', fallthrough: false }))

/** single()/fields() 대신 any()만 쓰면 LIMIT_UNEXPECTED_FILE(필드명 중복)을 피할 수 있음 */
app.post('/upload', upload.any(), (req, res) => {
  const files = (req.files || []).filter(
    (f) => f.fieldname === 'image' || f.fieldname === 'video',
  )
  if (files.length !== 1) {
    removeFiles(req.files)
    res.status(400).json({
      error:
        'multipart에 image 또는 video 파일을 정확히 하나 보내 주세요.',
    })
    return
  }
  const file = files[0]
  const url = `${publicBase}/files/${file.filename}`
  res.json({ url })
  cleanupExpiredUploads().catch(() => {})
})

/** 호환용: 옛 클라이언트가 이 경로로 video를 보낼 수 있음 — single() 쓰지 않음 */
app.post('/upload-video', upload.any(), (req, res) => {
  const vids = (req.files || []).filter((f) => f.fieldname === 'video')
  if (vids.length === 0) {
    removeFiles(req.files)
    res.status(400).json({
      error: 'video 필드로 파일을 보내 주세요.',
    })
    return
  }
  const primary = vids[0]
  for (const extra of vids.slice(1)) {
    unlinkOptional(extra.path)
  }
  const url = `${publicBase}/files/${primary.filename}`
  res.json({ url })
  cleanupExpiredUploads().catch(() => {})
})

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: '파일이 너무 큽니다.' })
      return
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      res.status(400).json({
        error: `허용되지 않은 필드: ${err.field}. image/video 단일 파일을 사용하거나 서버를 최신으로 맞추세요.`,
      })
      return
    }
  }
  console.error(err)
  res.status(500).json({ error: '업로드 처리 중 오류가 났습니다.' })
})

const port = Number(process.env.UPLOAD_PORT) || 3001
app.listen(port, () => {
  console.log(`[upload] listening on http://localhost:${port}`)
  console.log(`[upload] dir=${uploadDir} TTL≈${Math.round(uploadTtlMs / 3600000)}h`)
  console.log(
    `[upload] POST /upload | /upload-video (multer.any), PUBLIC_BASE_URL=${publicBase}`,
  )
  cleanupExpiredUploads().catch(() => {})
  setInterval(() => cleanupExpiredUploads().catch(() => {}), cleanupIntervalMs)
})
