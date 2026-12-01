import { Outlet, useLocation } from 'react-router-dom'
import { useLogout } from '@/features/auth'
import { PrimaryActionProvider } from '@/shared/primary-action'
import { MonthNavigator } from '@/shared/month'
import {
    AppTopBar,
    AppBottomNavigation,
    DesktopSidebar,
    ContextualFloatingActionButton,
    DashboardSectionNavigation,
    SkipLink,
} from '@/components/layout'

const monthNavRoutes = ['/transactions', '/budgets']

export const AppLayout = () => {
    const { logout, isPending: isLoggingOut } = useLogout()
    const { pathname } = useLocation()

    const showMonthNav = monthNavRoutes.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
    const showDashboardSections =
        pathname.startsWith('/dashboard') || pathname.startsWith('/transactions')

    return (
        <>
            <SkipLink />
            <DesktopSidebar />

            <PrimaryActionProvider>
                <div className="flex min-h-dvh flex-col lg:pl-64">
                    <AppTopBar onLogout={logout} isLoggingOut={isLoggingOut} />

                    {showDashboardSections && <DashboardSectionNavigation />}

                    {showMonthNav && (
                        <div className="flex p-4 items-center justify-center">
                            <MonthNavigator />
                        </div>
                    )}

                    <main
                        id="main-content"
                        tabIndex={-1}
                        className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 pb-[calc(6rem+1.5rem+env(safe-area-inset-bottom))]"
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
