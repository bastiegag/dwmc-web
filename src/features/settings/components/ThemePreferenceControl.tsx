import { Monitor, Moon, Sun } from 'lucide-react'
import { Label, RadioGroup, RadioGroupItem } from '@/components/ui'
import { useTheme, type Theme } from '@/shared/theme'

const themeOptions: Array<{ value: Theme; label: string; description: string; icon: typeof Sun }> =
    [
        {
            value: 'light',
            label: 'Light',
            description: 'Use the light application theme.',
            icon: Sun,
        },
        {
            value: 'dark',
            label: 'Dark',
            description: 'Use the dark application theme.',
            icon: Moon,
        },
        {
            value: 'system',
            label: 'System',
            description: 'Follow your device preference.',
            icon: Monitor,
        },
    ]

const isTheme = (value: string): value is Theme =>
    themeOptions.some((option) => option.value === value)

export const ThemePreferenceControl = () => {
    const { theme, setTheme } = useTheme()

    return (
        <RadioGroup
            value={theme}
            onValueChange={(value) => {
                if (isTheme(value)) setTheme(value)
            }}
            aria-label="Theme"
            className="grid gap-3 sm:grid-cols-3"
        >
            {themeOptions.map(({ value, label, description, icon: Icon }) => (
                <Label
                    key={value}
                    htmlFor={`theme-${value}`}
                    className="flex min-h-16 cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-accent has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 motion-reduce:transition-none sm:p-4"
                >
                    <RadioGroupItem id={`theme-${value}`} value={value} className="mt-0.5" />
                    <span className="space-y-1">
                        <span className="flex items-center gap-2 text-sm font-medium">
                            <Icon className="size-4" aria-hidden="true" />
                            {label}
                        </span>
                        <span className="block text-xs font-normal text-muted-foreground">
                            {description}
                        </span>
                    </span>
                </Label>
            ))}
        </RadioGroup>
    )
}
