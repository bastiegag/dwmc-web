import { useMemo, useState, useCallback } from 'react'
import { Alert } from '@/components/ui'
import { QueryState } from '@/components/feedback'
import type { Account } from '@/features/accounts/types/account.types'
import type { AccountFormValues } from '@/features/accounts/schemas/account.schema'
import {
    useAccounts,
    useCreateAccount,
    useUpdateAccount,
    useDeleteAccount,
} from '@/features/accounts/hooks'
import {
    AccountDialog,
    AccountList,
    AccountsSummary,
    EmptyAccountsState,
} from '@/features/accounts/components'
import { PageHeader } from '@/components/layout'
import { usePrimaryAction } from '@/shared/primary-action'
import { getErrorMessage } from '@/shared/errors'

export const AccountsPage = () => {
    const accountsQuery = useAccounts()
    const createMutation = useCreateAccount()
    const updateMutation = useUpdateAccount()
    const deleteMutation = useDeleteAccount()

    const [isDialogOpen, setDialogOpen] = useState(false)
    const [activeAccount, setActiveAccount] = useState<Account | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const openCreate = useCallback(() => {
        setActiveAccount(null)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    usePrimaryAction({
        label: 'Add account',
        onClick: openCreate,
    })

    const accounts = accountsQuery.data ?? []
    const activeAccounts = accounts.filter((account) => !account.isArchived)

    const initialValues = useMemo(() => {
        if (!activeAccount) return undefined
        return {
            name: activeAccount.name,
            type: activeAccount.type,
            startingBalance: activeAccount.startingBalance,
            goal: activeAccount.goal,
            color: activeAccount.color,
            icon: activeAccount.icon,
        }
    }, [activeAccount])

    const closeDialog = () => {
        setDialogOpen(false)
        setActiveAccount(null)
        setFormError(null)
    }

    const handleSubmit = async (values: AccountFormValues) => {
        try {
            if (activeAccount) {
                await updateMutation.mutateAsync({ id: activeAccount.id, input: values })
            } else {
                await createMutation.mutateAsync(values)
            }
            closeDialog()
        } catch (error) {
            setFormError(getErrorMessage(error, 'Unable to save account. Please try again.'))
        }
    }

    const handleArchive = async (account: Account) => {
        await deleteMutation.mutateAsync(account.id)
    }

    const hasAccountsData = accountsQuery.data !== undefined

    return (
        <section className="space-y-6" aria-labelledby="accounts-heading">
            <PageHeader
                id="accounts-heading"
                title="Accounts"
                description="Manage accounts where your money lives"
            />

            <QueryState
                isLoading={accountsQuery.isLoading}
                isError={accountsQuery.isError && !hasAccountsData}
                loadingLabel="Loading accounts"
                errorTitle="Could not load accounts"
                errorMessage={getErrorMessage(accountsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again in a moment."
                onRetry={() => void accountsQuery.refetch()}
            />

            {accountsQuery.isError && hasAccountsData ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Account list refresh failed"
                    description={
                        getErrorMessage(accountsQuery.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: accountsQuery.isFetching,
                        onClick: () => void accountsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {!accountsQuery.isLoading && hasAccountsData && activeAccounts.length === 0 ? (
                <EmptyAccountsState onCreate={openCreate} />
            ) : null}

            {!accountsQuery.isLoading && hasAccountsData && activeAccounts.length > 0 ? (
                <>
                    <AccountsSummary accounts={accounts} />
                    <AccountList
                        accounts={activeAccounts}
                        onEdit={(a) => {
                            setActiveAccount(a)
                            setFormError(null)
                            setDialogOpen(true)
                        }}
                    />
                </>
            ) : null}

            <AccountDialog
                open={isDialogOpen}
                mode={activeAccount ? 'edit' : 'create'}
                account={activeAccount}
                initialValues={initialValues}
                isPending={createMutation.isPending || updateMutation.isPending}
                isArchivePending={deleteMutation.isPending}
                errorMessage={formError}
                onOpenChange={(open) => {
                    if (!open) closeDialog()
                }}
                onSubmit={handleSubmit}
                onArchive={activeAccount ? () => handleArchive(activeAccount) : undefined}
            />
        </section>
    )
}
export default AccountsPage
