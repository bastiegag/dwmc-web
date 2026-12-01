import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Input } from '@/components/ui'
import { FormDrawer } from './FormDrawer'
import { SelectionDrawer } from './SelectionDrawer'

const meta = {
    title: 'Design System/Primitives/Overlays/Selection Drawer',
    component: SelectionDrawer,
    tags: ['autodocs'],
    args: {
        open: false,
        onOpenChange: () => undefined,
        title: 'Select option',
        trigger: <Button>Choose an option</Button>,
        children: <p>Select an option from the drawer.</p>,
    },
    parameters: {
        docs: {
            description: {
                component:
                    'SelectionDrawer is a controlled nested drawer for mobile form selectors. Keep the parent form mounted while it is open; use the existing Select or Popover on desktop.',
            },
        },
    },
} satisfies Meta<typeof SelectionDrawer>

export default meta
type Story = StoryObj<typeof meta>

const NestedSelectionExample = () => {
    const [parentOpen, setParentOpen] = useState(true)
    const [selectionOpen, setSelectionOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [selected, setSelected] = useState('Groceries')
    const options = ['Groceries', 'Dining', 'Transit'].filter((option) =>
        option.toLowerCase().includes(search.trim().toLowerCase()),
    )

    return (
        <FormDrawer
            open={parentOpen}
            onOpenChange={setParentOpen}
            title="New transaction"
            description="The draft stays mounted while you choose a category."
        >
            <div className="space-y-4 p-4">
                <Input aria-label="Transaction note" defaultValue="Keep this draft" />
                <SelectionDrawer
                    open={selectionOpen}
                    onOpenChange={setSelectionOpen}
                    title="Select category"
                    trigger={<Button variant="outlined">Category: {selected}</Button>}
                    search={{
                        label: 'Search categories',
                        value: search,
                        onChange: setSearch,
                    }}
                    footer={<Button onClick={() => setSelectionOpen(false)}>Done</Button>}
                >
                    <div className="space-y-2">
                        {options.map((option) => (
                            <Button
                                key={option}
                                variant={option === selected ? 'contained' : 'outlined'}
                                className="w-full justify-start"
                                onClick={() => {
                                    setSelected(option)
                                    setSelectionOpen(false)
                                    setSearch('')
                                }}
                            >
                                {option}
                            </Button>
                        ))}
                        {options.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No categories match your search.
                            </p>
                        ) : null}
                    </div>
                </SelectionDrawer>
            </div>
        </FormDrawer>
    )
}

export const NestedMobileForm: Story = {
    render: () => <NestedSelectionExample />,
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DarkTheme: Story = {
    render: () => <NestedSelectionExample />,
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
    decorators: [
        (Story) => (
            <div className="dark min-h-screen bg-background p-4">
                <Story />
            </div>
        ),
    ],
}
