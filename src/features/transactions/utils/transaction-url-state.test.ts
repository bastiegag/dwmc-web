import { describe, expect, it } from 'vitest'
import {
    buildTransactionSearchParams,
    getTransactionNavigationSearch,
    getTransactionUrlStateKey,
    parseTransactionUrlState,
    toTransactionRequestParams,
} from './transaction-url-state'

describe('transaction URL state', () => {
    it('keeps existing month URLs compatible and ignores invalid month values', () => {
        expect(parseTransactionUrlState(new URLSearchParams('month=2026-11')).period).toEqual({
            mode: 'monthly',
            month: '2026-11',
        })
        expect(parseTransactionUrlState(new URLSearchParams('month=2026-13')).period.mode).toBe(
            'monthly',
        )
    })

    it('parses weekly, yearly, and custom URL periods and safely falls back on invalid values', () => {
        expect(
            parseTransactionUrlState(new URLSearchParams('period=weekly&week=2026-11-23')).period,
        ).toEqual({ mode: 'weekly', anchorDate: '2026-11-23' })
        expect(
            parseTransactionUrlState(new URLSearchParams('period=yearly&year=2026')).period,
        ).toEqual({ mode: 'yearly', year: 2026 })
        expect(
            parseTransactionUrlState(
                new URLSearchParams('period=custom&startDate=2026-11-05&endDate=2026-11-22'),
            ).period,
        ).toEqual({
            mode: 'custom',
            startDate: '2026-11-05',
            endDate: '2026-11-22',
        })
        expect(
            parseTransactionUrlState(
                new URLSearchParams('period=weekly&week=2026-11-24&month=2026-10'),
            ).period,
        ).toEqual({ mode: 'monthly', month: '2026-10' })
        expect(
            parseTransactionUrlState(
                new URLSearchParams('period=custom&startDate=2026-11-23&endDate=2026-11-22'),
            ).period,
        ).not.toEqual({
            mode: 'custom',
            startDate: '2026-11-23',
            endDate: '2026-11-22',
        })
    })

    it('normalizes valid filters and ignores invalid types and overlong searches', () => {
        expect(
            parseTransactionUrlState(
                new URLSearchParams(
                    `search=${'x'.repeat(121)}&type=NOT_A_TYPE&accountId=%20account-1%20`,
                ),
            ).filters,
        ).toEqual({ search: '', accountId: 'account-1' })
    })

    it('preserves unrelated URL parameters and writes only the selected period and filters', () => {
        const params = buildTransactionSearchParams(
            new URLSearchParams(
                'month=2026-11&startDate=old&endDate=old&search=old&page=4&source=dashboard',
            ),
            { mode: 'weekly', anchorDate: '2026-11-26' },
            { search: ' coffee ', type: 'EXPENSE', accountId: 'account-1' },
        )

        expect(params.toString()).toBe(
            'source=dashboard&period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&accountId=account-1',
        )
        expect(params.has('month')).toBe(false)
        expect(params.has('startDate')).toBe(false)
        expect(params.has('endDate')).toBe(false)
        expect(params.has('page')).toBe(false)
    })

    it('preserves shared transaction state when switching views and drops History pagination', () => {
        expect(
            getTransactionNavigationSearch(
                '?period=weekly&week=2026-11-23&search=coffee&type=EXPENSE&page=4&source=dashboard',
            ),
        ).toBe('?source=dashboard&period=weekly&week=2026-11-23&search=coffee&type=EXPENSE')
    })

    it('maps every period to non-conflicting API parameters and includes filters and page', () => {
        expect(
            toTransactionRequestParams(
                { mode: 'monthly', month: '2026-11' },
                { search: '', type: 'EXPENSE' },
                1,
            ),
        ).toEqual({ month: '2026-11', search: '', type: 'EXPENSE', page: 1 })
        expect(
            toTransactionRequestParams(
                { mode: 'weekly', anchorDate: '2026-11-26' },
                { search: 'market' },
                2,
            ),
        ).toEqual({
            startDate: '2026-11-23',
            endDate: '2026-11-29',
            search: 'market',
            page: 2,
        })
        expect(
            toTransactionRequestParams({ mode: 'yearly', year: 2026 }, { search: '' }, 1),
        ).toEqual({
            startDate: '2026-01-01',
            endDate: '2026-12-31',
            search: '',
            page: 1,
        })
        expect(
            toTransactionRequestParams(
                { mode: 'custom', startDate: '2026-11-05', endDate: '2026-11-22' },
                { search: '' },
                1,
            ),
        ).toEqual({
            startDate: '2026-11-05',
            endDate: '2026-11-22',
            search: '',
            page: 1,
        })
    })

    it('builds a stable key from a period and its normalized filters', () => {
        expect(
            getTransactionUrlStateKey(
                { mode: 'monthly', month: '2026-11' },
                { search: ' market ', type: 'EXPENSE' },
            ),
        ).toBe(
            getTransactionUrlStateKey(
                { mode: 'monthly', month: '2026-11' },
                { search: 'market', type: 'EXPENSE' },
            ),
        )
    })
})
