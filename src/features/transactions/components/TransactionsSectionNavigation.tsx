import { SectionNavigation } from '@/components/layout'

type Props = {
    search: string
}

export const TransactionsSectionNavigation = ({ search }: Props) => (
    <SectionNavigation
        ariaLabel="Transactions views"
        items={[
            { name: 'Overview', to: { pathname: '/transactions', search } },
            { name: 'History', to: { pathname: '/transactions/list', search } },
        ]}
    />
)

export default TransactionsSectionNavigation
