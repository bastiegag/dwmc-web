import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { FinanceSelectionBadge } from './FinanceSelectionBadge'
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

export const RichOptionsWithSearch: Story = {
    args: {
        value: 'checking',
        search: { label: 'Search accounts' },
        options: [
            {
                value: 'checking',
                label: 'Everyday spending',
                textValue: 'Everyday spending',
                leading: <FinanceSelectionBadge icon="wallet" color="primary" />,
                selectedLeading: (
                    <FinanceSelectionBadge icon="wallet" color="primary" size="selected" />
                ),
            },
            {
                value: 'savings',
                label: 'Savings',
                textValue: 'Savings',
                leading: <FinanceSelectionBadge icon="piggy-bank" color="success" />,
                selectedLeading: (
                    <FinanceSelectionBadge icon="piggy-bank" color="success" size="selected" />
                ),
            },
        ],
    },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const RichGroupedOptions: Story = {
    args: {
        value: 'groceries',
        search: { label: 'Search categories' },
        options: [{ value: 'none', label: 'No category', textValue: 'No category' }],
        groups: [
            {
                label: 'Food',
                searchText: 'Food',
                options: [
                    {
                        value: 'groceries',
                        label: 'Groceries',
                        textValue: 'Groceries',
                        searchText: 'Groceries Food',
                        leading: <FinanceSelectionBadge icon="shopping-cart" color="warning" />,
                        selectedLeading: (
                            <FinanceSelectionBadge
                                icon="shopping-cart"
                                color="warning"
                                size="selected"
                            />
                        ),
                    },
                ],
            },
        ],
    },
    parameters: { viewport: { defaultViewport: 'desktop' } },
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
