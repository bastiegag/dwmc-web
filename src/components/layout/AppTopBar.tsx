import { Link } from 'react-router-dom'
import { LogOut, Wrench } from 'lucide-react'

import { Button, Stack } from '@/components/ui'
import { ThemeToggle } from './ThemeToggle'
import { Logo } from './Logo'

export interface AppTopBarProps {
    onLogout: () => void
    isLoggingOut?: boolean
}

export const AppTopBar = ({ onLogout, isLoggingOut = false }: AppTopBarProps) => {
    return (
        <header className="bg-primary py-2 px-4 text-primary-foreground">
            <Stack direction="horizontal" gap={4} align="center" justify="between">
                <Link
                    to="/dashboard"
                    aria-label="Dude, where's my cash? — Home"
                    className="flex min-w-0 flex-1 items-center"
                >
                    <Logo className="size-6 shrink-0 mr-2" />

                    <span className="truncate text-sm sm:text-base">Dude, where's my cash?</span>
                </Link>

                <Stack direction="horizontal" gap={1} align="center">
                    <ThemeToggle />

                    <Link
                        to="/tools"
                        aria-label="Tools and settings"
                        className="inline-flex min-h-11 items-center gap-1 rounded px-1 text-sm font-medium hover:bg-primary-border/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:px-2 lg:hidden"
                    >
                        <Wrench className="size-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Tools</span>
                    </Link>

                    <Button
                        type="button"
                        variant="link"
                        color="theme"
                        icon
                        aria-label="Sign out"
                        onClick={onLogout}
                        disabled={isLoggingOut}
                    >
                        <LogOut aria-hidden="true" />
                    </Button>
                </Stack>
            </Stack>
        </header>
    )
}
