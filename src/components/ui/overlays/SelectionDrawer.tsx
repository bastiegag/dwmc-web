import { X } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'

import { Button } from '@/components/ui/actions/Button'
import { Input } from '@/components/ui/forms/Input'

import { cn } from '@/lib/utils'

import {
    Drawer,
    DrawerBody,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHandle,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from './Drawer'

export type SelectionDrawerProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    trigger: ReactElement
    search?: {
        label: string
        value: string
        onChange: (value: string) => void
        placeholder?: string
    }
    footer?: ReactNode
    preventClose?: boolean
    className?: string
    children: ReactNode
}

export const SelectionDrawer = ({
    open,
    onOpenChange,
    title,
    trigger,
    search,
    footer,
    preventClose = false,
    className,
    children,
}: SelectionDrawerProps) => (
    <Drawer open={open} onOpenChange={onOpenChange} preventClose={preventClose}>
        <DrawerTrigger render={trigger} />
        <DrawerContent className={cn('overflow-hidden', className)}>
            <DrawerHandle />
            <DrawerHeader className="flex-row items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <DrawerTitle>{title}</DrawerTitle>
                    <DrawerDescription className="sr-only">
                        Choose an option. Your current form will remain open.
                    </DrawerDescription>
                </div>
                <DrawerClose
                    render={
                        <Button
                            type="button"
                            variant="outlined"
                            icon
                            disabled={preventClose}
                            aria-label={`Close ${title.toLowerCase()}`}
                        />
                    }
                >
                    <X aria-hidden="true" />
                </DrawerClose>
            </DrawerHeader>
            {search ? (
                <div className="shrink-0 py-4">
                    <Input
                        type="search"
                        aria-label={search.label}
                        placeholder={search.placeholder ?? search.label}
                        value={search.value}
                        onChange={(event) => search.onChange(event.currentTarget.value)}
                    />
                </div>
            ) : null}
            <DrawerBody className="min-h-0 space-y-4 py-2">{children}</DrawerBody>
            {footer ? <DrawerFooter>{footer}</DrawerFooter> : null}
        </DrawerContent>
    </Drawer>
)
