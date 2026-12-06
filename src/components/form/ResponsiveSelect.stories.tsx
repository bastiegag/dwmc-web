import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ResponsiveSelect } from './ResponsiveSelect'

const options = [
    { value: 'checking', label: 'Everyday spending' },
    { value: 'savings', label: 'Savings' },
    { value: 'closed', label: 'Closed account', disabled: true },
]

const meta = {
    title: 'Design System/Form Fields/Responsive Select',
    component: ResponsiveSelect,
    tags: ['autodocs'],
    args: {
        id: 'responsive-account',
        label: 'Account',
        options,
        placeholder: 'Choose an account',
    },
} satisfies Meta<typeof ResponsiveSelect>

export default meta
type Story = StoryObj<typeof meta>

export const Desktop: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const MobileDrawer: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const MobileMenuRows: Story = {
    args: {
        value: 'checking',
        title: 'Choose an account',
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const GroupedOptions: Story = {
    args: {
        options: undefined,
        groups: [
            { label: 'Cash accounts', options },
            { label: 'Credit', options: [{ value: 'visa', label: 'Credit card' }] },
        ],
    },
}

export const Controlled: Story = {
    render: function ControlledResponsiveSelect() {
        const [value, setValue] = useState<string | null>('checking')

        return (
            <ResponsiveSelect
                id="controlled-responsive-account"
                label="Account"
                options={options}
                value={value}
                onValueChange={setValue}
            />
        )
    },
}

export const DarkTheme: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
