import type { Meta, StoryObj } from '@storybook/react-vite'
import { MemoryRouter } from 'react-router-dom'
import { TransactionsSectionNavigation } from './TransactionsSectionNavigation'

const NavigationStory = ({ route }: { route: string }) => (
    <MemoryRouter initialEntries={[route]}>
        <TransactionsSectionNavigation search="?month=2026-11&search=coffee" />
    </MemoryRouter>
)

const meta = {
    title: 'Features/Transactions/Section Navigation',
    component: TransactionsSectionNavigation,
    args: { search: '?month=2026-11&search=coffee' },
    parameters: { layout: 'fullscreen' },
    render: () => <NavigationStory route="/transactions" />,
} satisfies Meta<typeof TransactionsSectionNavigation>

export default meta
type Story = StoryObj<typeof meta>

export const Overview: Story = {}

export const History: Story = {
    render: () => <NavigationStory route="/transactions/list?month=2026-11&search=coffee" />,
}
