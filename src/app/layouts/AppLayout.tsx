import { Outlet, useLocation } from 'react-router-dom'

import {
    AppBottomNavigation,
    AppTopBar,
    ContextualFloatingActionButton,
    DesktopSidebar,
    SectionNavigation,
    SkipLink,
} from '@/components/layout'

import { useLogout } from '@/features/auth'
import { getTransactionNavigationSearch } from '@/features/transactions/navigation'

import { MonthNavigator, useSelectedMonth } from '@/shared/month'
import { PrimaryActionProvider } from '@/shared/primary-action'

const monthNavRoutes = ['/budgets']

const getSectionNavigation = (pathname: string, search: string) => {
    if (pathname === '/transactions' || pathname === '/transactions/list') {
        const transactionSearch = getTransactionNavigationSearch(search)
        return {
            ariaLabel: 'Transactions views',
            items: [
                {
                    name: 'Overview',
                    to: { pathname: '/transactions', search: transactionSearch },
                },
                {
                    name: 'History',
                    to: { pathname: '/transactions/list', search: transactionSearch },
                },
            ],
        }
    }

    if (pathname === '/budgets' || pathname === '/budgets/remaining') {
        return {
            ariaLabel: 'Budget views',
            items: [
                { name: 'Plan', to: { pathname: '/budgets', search } },
                { name: 'Remaining', to: { pathname: '/budgets/remaining', search } },
            ],
        }
    }

    return null
}

export const AppLayout = () => {
    const { logout, isPending: isLoggingOut } = useLogout()
    const { pathname, search } = useLocation()
    const { label, goToPreviousMonth, goToNextMonth } = useSelectedMonth()

    const sectionNavigation = getSectionNavigation(pathname, search)
    const showMonthNav = monthNavRoutes.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
    return (
        <>
            <SkipLink />
            <DesktopSidebar />

            <PrimaryActionProvider>
                <div className="flex min-h-dvh flex-col lg:pl-64">
                    <AppTopBar onLogout={logout} isLoggingOut={isLoggingOut} />

                    {sectionNavigation ? (
                        <SectionNavigation
                            ariaLabel={sectionNavigation.ariaLabel}
                            items={sectionNavigation.items}
                        />
                    ) : null}

                    {showMonthNav && (
                        <div className="flex p-4 items-center justify-center">
                            <MonthNavigator
                                label={label}
                                onPreviousMonth={goToPreviousMonth}
                                onNextMonth={goToNextMonth}
                            />
                        </div>
                    )}

                    <main
                        id="main-content"
                        tabIndex={-1}
                        className="flex-1 px-4 py-6 pb-[calc(6rem+1.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8 lg:pb-8"
                    >
                        <Outlet />
                    </main>
                </div>

                <AppBottomNavigation />
                <ContextualFloatingActionButton />
            </PrimaryActionProvider>
        </>
    )
}
