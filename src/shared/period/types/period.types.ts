export type PeriodMode = 'weekly' | 'monthly' | 'yearly' | 'custom'
export type DateOnly = string

export type Period =
    | {
          mode: 'weekly'
          anchorDate: DateOnly
      }
    | {
          mode: 'monthly'
          month: string
      }
    | {
          mode: 'yearly'
          year: number
      }
    | {
          mode: 'custom'
          startDate: DateOnly
          endDate: DateOnly
      }

export type PeriodRange = {
    startDate: DateOnly
    endDate: DateOnly
}

export type TransactionPeriodQueryParams =
    | { month: string; startDate?: never; endDate?: never }
    | { month?: never; startDate: DateOnly; endDate: DateOnly }
