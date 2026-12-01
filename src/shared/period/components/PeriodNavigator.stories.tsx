import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { PeriodNavigator } from './PeriodNavigator'

const meta = {
    title: 'Design System/Patterns/Period Navigation/Period Navigator',
    component: PeriodNavigator,
    tags: ['autodocs'],
    args: {
        label: 'November 2026',
        onPrevious: fn(),
        onNext: fn(),
    },
    decorators: [
        (Story) => (
            <div className="w-full max-w-[420px]">
                <Story />
            </div>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    'Controlled, page-agnostic period navigation. Callers provide the label, optional subtitle, and navigation or selection callbacks.',
            },
        },
    },
} satisfies Meta<typeof PeriodNavigator>

export default meta
type Story = StoryObj<typeof meta>

export const Monthly: Story = {
    args: { label: 'November 2026' },
}

export const Weekly: Story = {
    args: { label: 'Nov 23 – Nov 29, 2026', subtitle: '23 transactions' },
}

export const Yearly: Story = {
    args: { label: '2026', subtitle: '1 transaction' },
}

export const CustomRange: Story = {
    args: { label: 'Nov 5 – Nov 22, 2026', subtitle: '0 transactions' },
}

export const WithoutSubtitle: Story = {
    args: { label: 'November 2026', subtitle: undefined },
}

export const ZeroTransactions: Story = {
    args: { label: 'November 2026', subtitle: '0 transactions' },
}

export const OneTransaction: Story = {
    args: { label: 'November 2026', subtitle: '1 transaction' },
}

export const LoadingSubtitle: Story = {
    args: {
        label: 'November 2026',
        subtitle: '23 transactions',
        isSubtitleLoading: true,
    },
}

export const DisabledPrevious: Story = {
    args: { label: 'November 2026', previousDisabled: true },
}

export const DisabledNavigation: Story = {
    args: { label: 'November 2026', previousDisabled: true, nextDisabled: true },
}

export const InteractivePeriodLabel: Story = {
    args: { label: 'November 2026', onPeriodClick: fn() },
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole('button', { name: 'Choose period: November 2026' }))
        await expect(args.onPeriodClick).toHaveBeenCalledOnce()
    },
}

export const LongLabel: Story = {
    args: {
        label: 'November 23 through December 29, 2026',
        subtitle: '23 transactions',
    },
}

export const MobileViewport: Story = {
    args: { label: 'Nov 23 – Nov 29, 2026', subtitle: '23 transactions' },
    render: (args) => (
        <div className="w-[320px]">
            <PeriodNavigator {...args} />
        </div>
    ),
}

export const DarkTheme: Story = {
    args: { label: 'November 2026', subtitle: '23 transactions' },
    render: (args) => (
        <div className="dark rounded-xl bg-background p-4">
            <PeriodNavigator {...args} />
        </div>
    ),
}
