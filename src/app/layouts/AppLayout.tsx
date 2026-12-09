import { Outlet, useLocation } from 'react-router-dom'

import {
    AppBottomNavigation,
    AppTopBar,
    ContextualFloatingActionButton,
    DesktopSidebar,
    SkipLink,
} from '@/components/layout'

import { useLogout } from '@/features/auth'

import { MonthNavigator, useSelectedMonth } from '@/shared/month'
import { PrimaryActionProvider } from '@/shared/primary-action'

const monthNavRoutes = ['/budgets']

export const AppLayout = () => {
    const { logout, isPending: isLoggingOut } = useLogout()
    const { pathname } = useLocation()
    const { label, goToPreviousMonth, goToNextMonth } = useSelectedMonth()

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
