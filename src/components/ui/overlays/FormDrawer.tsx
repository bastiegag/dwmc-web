import { X } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/actions/Button'

import { cn } from '@/lib/utils'

import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerHandle,
    DrawerHeader,
    DrawerTitle,
} from './Drawer'

export type FormDrawerProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: ReactNode
    description?: ReactNode
    closeLabel?: string
    preventClose?: boolean
    fullScreen?: boolean
    className?: string
    children: ReactNode
}

export const FormDrawer = ({
    open,
    onOpenChange,
    title,
    description,
    closeLabel = 'Close form',
    preventClose = false,
    fullScreen = false,
    className,
    children,
}: FormDrawerProps) => (
    <Drawer open={open} onOpenChange={onOpenChange} preventClose={preventClose}>
        <DrawerContent fullScreen={fullScreen} className={cn('overflow-hidden', className)}>
            <DrawerHandle />
            <DrawerHeader className="flex-row items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <DrawerTitle>{title}</DrawerTitle>
                    {description ? <DrawerDescription>{description}</DrawerDescription> : null}
                </div>
                <DrawerClose
                    render={
                        <Button
                            type="button"
                            variant="outlined"
                            icon
                            disabled={preventClose}
                            aria-label={closeLabel}
                        />
                    }
                >
                    <X aria-hidden="true" />
                </DrawerClose>
            </DrawerHeader>
            {children}
        </DrawerContent>
    </Drawer>
)
