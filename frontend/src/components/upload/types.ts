export interface SelectedUploadFile {
  fileName: string
  size: number
  /** Persisted uploaded-file ID after starting the operation. */
  uploadId: string | null
  file: File | null
  recordCount: number
  skipped: number
  error: string | null
}
