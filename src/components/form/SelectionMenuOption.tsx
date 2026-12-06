import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { RadioGroupItem } from '@/components/ui/forms/RadioGroup'

type SelectionMenuOptionProps = {
    value: string
    selected: boolean
    disabled?: boolean
    onSameSelected: () => void
    children: ReactNode
}

export const SelectionMenuOption = ({
    value,
    selected,
    disabled,
    onSameSelected,
    children,
}: SelectionMenuOptionProps) => (
    <RadioGroupItem
        value={value}
        disabled={disabled}
        showIndicator={false}
        onClick={() => {
            if (selected) onSameSelected()
        }}
        className="h-auto min-h-11 w-full justify-start rounded-sm border-0 bg-transparent p-0 pr-3 pl-8 text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground data-checked:text-foreground"
    >
        <span className="absolute left-2 flex size-4 items-center justify-center">
            {selected ? <Check className="size-4" aria-hidden="true" /> : null}
        </span>
        <span className="min-w-0 flex-1 truncate">{children}</span>
    </RadioGroupItem>
)
