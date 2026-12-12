import { describe, expect, it } from 'vitest'

import { TransactionActivityCounts } from '@/features/transactions/components/TransactionActivityCounts'

import { render, screen } from '@/test/utils/render'

describe('TransactionActivityCounts', () => {
    it('uses singular and plural labels for backend transaction counts', () => {
        render(<TransactionActivityCounts counts={{ income: 1, expense: 3, transfer: 1 }} />)

        expect(screen.getByText('1 income transaction')).toBeInTheDocument()
        expect(screen.getByText('3 expense transactions')).toBeInTheDocument()
        expect(screen.getByText('1 transfer')).toBeInTheDocument()
    })

    it('renders zero counts without hiding any transaction type', () => {
        render(<TransactionActivityCounts counts={{ income: 0, expense: 0, transfer: 0 }} />)

        expect(screen.getByText('0 income transactions')).toBeInTheDocument()
        expect(screen.getByText('0 expense transactions')).toBeInTheDocument()
        expect(screen.getByText('0 transfers')).toBeInTheDocument()
    })
})
