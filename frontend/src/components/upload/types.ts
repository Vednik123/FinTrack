export interface SelectedUploadFile {
  fileName: string
  size: number
  /** Upload record in the workspace, `null` when the file failed validation. */
  uploadId: string | null
  recordCount: number
  skipped: number
  error: string | null
}
