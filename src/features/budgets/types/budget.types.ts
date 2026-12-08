export type BudgetCategory = {
    id: string
    name: string
    icon: string
    sectionId: string
    section: {
        id: string
        name: string
        color: string
    }
}

export type BudgetSection = {
    id: string
    userProfileId: string
    name: string
    month: string
    createdAt: string
    updatedAt: string
}

export type Budget = {
    id: string
    budgetSectionId: string
    budgetSection: Pick<BudgetSection, 'id' | 'name' | 'month'>
    month: string
    amount: number
    spent: number
    remaining: number
    progress: number
    isOverBudget: boolean
    transactionCount: number
    isArchived: boolean
    createdAt: string
    updatedAt: string
    category: BudgetCategory
}

export type GetBudgetsParams = {
    month?: string
    categoryId?: string
    includeArchived?: boolean
}

export type CreateBudgetPayload = {
    categoryId: string
    budgetSectionId: string
    month: string
    amount: number
}

export type UpdateBudgetPayload = {
    categoryId?: string
    budgetSectionId?: string
    amount?: number
    isArchived?: boolean
}

export type CreateBudgetSectionPayload = {
    name: string
    month: string
}

export type UpdateBudgetSectionPayload = {
    name: string
}
