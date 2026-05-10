/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** File System Access API — 저장 위치 선택 (Chrome/Edge 등) */
interface FileSystemWritableFileStream extends WritableStream {
  close(): Promise<void>
}

interface SaveFilePickerOptions {
  suggestedName?: string
  types?: Array<{
    description?: string
    accept: Record<string, string[]>
  }>
}

interface FilePickerFileSystemFileHandle {
  createWritable(): Promise<FileSystemWritableFileStream>
}

interface ImportMetaEnv {
  readonly VITE_UPLOAD_API?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  showSaveFilePicker?: (
    options?: SaveFilePickerOptions,
  ) => Promise<FilePickerFileSystemFileHandle>
}

