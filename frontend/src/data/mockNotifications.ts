import type { DashboardNotification } from '@/types'

export const mockNotifications: DashboardNotification[] = [
  {
    id: 'NTF-01',
    title: 'Reconciliation failed',
    detail: 'RUN-2039 stopped — transaction_date column missing in axis_statement_w51.csv.',
    time: '23 Dec, 4:08 PM',
    unread: true,
    tone: 'danger',
  },
  {
    id: 'NTF-02',
    title: 'Reconciliation completed',
    detail: 'RUN-2041 matched 4,388 of 4,812 records with 424 discrepancies.',
    time: '27 Dec, 6:42 PM',
    unread: true,
    tone: 'success',
  },
  {
    id: 'NTF-03',
    title: 'Import needs attention',
    detail: 'JOB-3053 failed at line 1209 — invalid amount format.',
    time: '23 Dec, 4:07 PM',
    unread: true,
    tone: 'warning',
  },
  {
    id: 'NTF-04',
    title: 'Processing started',
    detail: 'kotak_statement_dec.csv (3,610 records) is being matched in RUN-2037.',
    time: '28 Dec, 8:05 AM',
    unread: false,
    tone: 'info',
  },
]
