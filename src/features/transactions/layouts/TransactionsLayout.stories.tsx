import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { TransactionsLayout } from './TransactionsLayout'
import { TransactionsOverviewPage } from '../pages/TransactionsOverviewPage'
import { TransactionsPage } from '../pages/TransactionsPage'
import { PrimaryActionProvider } from '@/shared/primary-action'
import { authSessionQueryKey } from '@/features/auth/hooks'
import { accountQueryKeys } from '@/features/accounts/hooks/use-accounts'
import { sectionQueryKeys } from '@/features/categories/hooks/use-sections'
import { transactionQueryKeys } from '@/features/transactions/hooks/use-transactions'
import { toTransactionRequestParams } from '@/features/transactions/utils/transaction-url-state'
import type { Transaction } from '@/features/transactions/types/transaction.types'

const storyTransaction: Transaction = {
    id: 'story-transaction',
    type: 'EXPENSE',
    amount: 24.5,
    date: '2026-11-18',
    merchant: 'Neighborhood Market',
    note: null,
    accountId: 'story-account',
    fromAccountId: null,
    toAccountId: null,
    categoryId: null,
    isArchived: false,
    createdAt: '2026-11-18T12:00:00.000Z',
    updatedAt: '2026-11-18T12:00:00.000Z',
    account: {
        id: 'story-account',
        name: 'Everyday account',
        color: 'blue',
        icon: 'wallet',
    },
}

const createStoryQueryClient = () => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false, staleTime: Infinity, refetchOnWindowFocus: false },
            mutations: { retry: false },
        },
    })
    const month = '2026-11'
    const filters = { search: '' }
    const response = {
        data: [storyTransaction],
        meta: { page: 1, pageSize: 25, total: 1, totalPages: 1 },
    }

    queryClient.setQueryData(authSessionQueryKey, null)
    queryClient.setQueryData(accountQueryKeys.list({ includeArchived: false }), [])
    queryClient.setQueryData(
        sectionQueryKeys.list({ includeCategories: true, includeArchived: false }),
        [],
    )
    queryClient.setQueryData(
        transactionQueryKeys.list({
            ...toTransactionRequestParams(month, filters, 1),
            pageSize: 1,
        }),
        response,
    )
    queryClient.setQueryData(
        transactionQueryKeys.list(toTransactionRequestParams(month, filters, 1)),
        response,
    )

    return queryClient
}

const LayoutStory = ({ initialEntry }: { initialEntry: string }) => {
    const [queryClient] = useState(createStoryQueryClient)

    return (
        <QueryClientProvider client={queryClient}>
            <PrimaryActionProvider>
                <MemoryRouter initialEntries={[initialEntry]}>
                    <Routes>
                        <Route path="/transactions" element={<TransactionsLayout />}>
                            <Route index element={<TransactionsOverviewPage />} />
                            <Route path="list" element={<TransactionsPage />} />
                        </Route>
                    </Routes>
                </MemoryRouter>
            </PrimaryActionProvider>
        </QueryClientProvider>
    )
}

const meta = {
    title: 'Features/Transactions/Transactions Layout',
    component: TransactionsLayout,
    parameters: { layout: 'fullscreen' },
    render: () => <LayoutStory initialEntry="/transactions?month=2026-11" />,
} satisfies Meta<typeof TransactionsLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}

export const History: Story = {
    render: () => <LayoutStory initialEntry="/transactions/list?month=2026-11" />,
}

export const FilterDialog: Story = {
    render: () => <LayoutStory initialEntry="/transactions?month=2026-11" />,
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(
            canvas.getByRole('button', {
                name: 'Open transaction filters: November 2026',
            }),
        )
    },
}

export const Mobile: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    decorators: [
        (StoryComponent) => (
            <div className="dark min-h-screen bg-background text-foreground">
                <StoryComponent />
            </div>
        ),
    ],
}
