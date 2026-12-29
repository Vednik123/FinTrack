export type CsvRow = Record<string, string>

export interface ParsedCsv {
  headers: string[]
  rows: CsvRow[]
}

/** Splits CSV text into rows of cells. Handles quoted fields, escaped quotes and CRLF. */
function splitRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  const source = text.replace(/^\uFEFF/, '')

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]

    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"'
          index += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
      continue
    }

    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows.filter((cells) => cells.some((value) => value.trim() !== ''))
}

export function parseCsv(text: string): ParsedCsv {
  const [headerRow = [], ...bodyRows] = splitRows(text)
  const headers = headerRow.map((header) => header.trim())

  const rows = bodyRows.map((cells) => {
    const row: CsvRow = {}
    headers.forEach((header, index) => {
      row[header] = (cells[index] ?? '').trim()
    })
    return row
  })

  return { headers, rows }
}

function escapeCell(value: string | number | null | undefined) {
  if (value == null) return ''
  const raw = String(value)
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`
  }
  return raw
}

export interface CsvColumn<T> {
  header: string
  value: (row: T) => string | number | null | undefined
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]) {
  const headerLine = columns.map((column) => escapeCell(column.header)).join(',')
  const body = rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(','))
  return [headerLine, ...body].join('\n')
}

export function getRowValue(row: CsvRow, key: string) {
  const normalizedKey = key.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  const match = Object.keys(row).find(
    (candidate) => candidate.trim().toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedKey,
  )
  return match ? row[match] : undefined
}
