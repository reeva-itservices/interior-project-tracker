import { Suspense } from "react";
import { getBudgetSummary, getExpenses, getCategories } from "@/lib/actions/budget";
import { getRooms } from "@/lib/actions/rooms";
import { getAgencies } from "@/lib/actions/agencies";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { PAYMENT_STATUS_CONFIG } from "@/lib/constants";
import { formatCurrency, budgetPercentage, budgetHealthColor } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils";
import { IndianRupee, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { BudgetActions } from "@/components/budget/budget-actions";

export const metadata = {
  title: "Budget | Interior Project Tracker",
};

function BudgetSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-1/4" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

async function BudgetContent({ projectId }: { projectId: string }) {
  const [summary, expenses, categories, rooms, agencies] = await Promise.all([
    getBudgetSummary(projectId),
    getExpenses(projectId),
    getCategories(projectId),
    getRooms(projectId),
    getAgencies(projectId),
  ]);

  const budgetPct = budgetPercentage(summary.totalSpent, summary.totalBudget);
  const healthColor = budgetHealthColor(budgetPct);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Budget</h1>
          <p className="text-muted-foreground">
            Track expenses and budget allocation.
          </p>
        </div>
        <BudgetActions
          projectId={projectId}
          categories={categories ?? []}
          rooms={rooms ?? []}
          agencies={agencies ?? []}
        />
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Budget
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.totalBudget)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Spent
            </CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" style={{ color: healthColor }}>
              {formatCurrency(summary.totalSpent)}
            </div>
            <Progress value={budgetPct} className="mt-2 h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {budgetPct}% of budget
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Remaining
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.totalRemaining)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Payments
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(summary.totalPending)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {summary.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No categories yet. Add a budget category to get started.
            </p>
          ) : (
            <div className="space-y-4">
              {summary.categoryBreakdown.map((cat) => (
                <div key={cat.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: cat.color || "#7C9A82" }}
                      />
                      <span className="font-medium text-sm">{cat.name}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {formatCurrency(cat.spent)} / {formatCurrency(cat.estimated_budget ?? 0)}
                    </div>
                  </div>
                  <Progress value={cat.percentage} className="h-2" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expenses Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            All Expenses ({expenses?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!expenses || expenses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No expenses recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 font-medium">Description</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Amount</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => {
                    const payStatus =
                      PAYMENT_STATUS_CONFIG[
                        expense.payment_status as keyof typeof PAYMENT_STATUS_CONFIG
                      ];
                    return (
                      <tr key={expense.id} className="border-b last:border-0">
                        <td className="py-3">
                          <span className="line-clamp-1">{expense.description}</span>
                          {expense.rooms && (
                            <span className="text-xs text-muted-foreground block">
                              {(expense.rooms as { name: string }).name}
                            </span>
                          )}
                        </td>
                        <td className="py-3">
                          {expense.work_categories ? (
                            <span className="flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor:
                                    (expense.work_categories as { color?: string }).color ||
                                    "#7C9A82",
                                }}
                              />
                              {(expense.work_categories as { name: string }).name}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-3 font-medium">
                          {formatCurrency(expense.amount)}
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {formatDate(expense.date)}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant="outline"
                            className="text-xs"
                            style={{ color: payStatus?.color }}
                          >
                            {payStatus?.label ?? expense.payment_status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default async function BudgetPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  return (
    <Suspense fallback={<BudgetSkeleton />}>
      <BudgetContent projectId={projectId} />
    </Suspense>
  );
}
