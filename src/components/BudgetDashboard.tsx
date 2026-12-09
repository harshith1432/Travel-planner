import React, { useState, useMemo } from "react";
import {
  Wallet,
  PiggyBank,
  Check,
  TrendingDown,
  Sparkles,
  Info,
  DollarSign,
  Plus,
  Zap,
  CreditCard,
  Receipt,
} from "lucide-react";
import { ExpenseItem, BudgetSavingsSuggestion } from "../types";

interface BudgetDashboardProps {
  totalBudget: number;
  estimatedCost: number;
  remainingBudget: number;
  expenses: ExpenseItem[];
  suggestions: BudgetSavingsSuggestion[];
  onApplySavings: (suggestionText: string) => void;
  savingsLoading: string | null;
  onAddManualExpense: (title: string, amount: number, category: any) => void;
}

const CATEGORIES = ["Food", "Hotel", "Transport", "Tickets", "Shopping", "Other"] as const;

const CATEGORY_CONFIG = {
  Food: { icon: Receipt, color: "orange", bg: "bg-orange-100", text: "text-orange-600" },
  Hotel: { icon: CreditCard, color: "sky", bg: "bg-sky-100", text: "text-sky-600" },
  Transport: { icon: DollarSign, color: "indigo", bg: "bg-indigo-100", text: "text-indigo-600" },
  Tickets: { icon: Sparkles, color: "primary", bg: "bg-primary-100", text: "text-primary-600" },
  Shopping: { icon: PiggyBank, color: "pink", bg: "bg-pink-100", text: "text-pink-600" },
  Other: { icon: Info, color: "neutral", bg: "bg-neutral-100", text: "text-neutral-600" },
} as const;

export default function BudgetDashboard({
  totalBudget = 1000,
  estimatedCost = 0,
  remainingBudget = 0,
  expenses = [],
  suggestions = [],
  onApplySavings,
  savingsLoading,
  onAddManualExpense,
}: BudgetDashboardProps) {
  const [manualTitle, setManualTitle] = useState("");
  const [manualAmount, setManualAmount] = useState("");
  const [manualCategory, setManualCategory] = useState<typeof CATEGORIES[number]>("Food");
  const [showAddForm, setShowAddForm] = useState(false);

  const spentPercentage = Math.min(100, Math.round((estimatedCost / totalBudget) * 100));
  const budgetStatus = spentPercentage > 90 ? "danger" : spentPercentage > 75 ? "warning" : "success";

  const categoryTotals = useMemo(() =>
    CATEGORIES.reduce((acc, cat) => {
      const sum = expenses
        .filter((e) => e.category === cat)
        .reduce((s, item) => s + item.amount, 0);
      acc[cat] = sum;
      return acc;
    }, {} as Record<string, number>)
  , [expenses]);

  const totalByCategory = Object.values(categoryTotals).reduce((a, b) => a + b, 0);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle || !manualAmount) return;
    onAddManualExpense(manualTitle, Number(manualAmount), manualCategory);
    setManualTitle("");
    setManualAmount("");
    setShowAddForm(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Financial Overview & Expenses */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Wallet Card */}
        <div className="card card-elevated p-6 bg-neutral-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-500/10 rounded-full blur-3xl" />
          </div>

          <div className="relative flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <p className="text-neutral-400 text-xs font-mono tracking-wider uppercase">Active Wallet Limit</p>
                <p className="text-3xl font-extrabold tracking-tight mt-1">₹{totalBudget.toLocaleString()}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-neutral-500 block font-mono">Status</span>
              <span className={`badge ${budgetStatus === "danger" ? "bg-danger-500/20 border-danger-500 text-danger-400" : budgetStatus === "warning" ? "bg-warning-500/20 border-warning-500 text-warning-400" : "badge-success"} mt-2`}>
                {budgetStatus === "danger" ? "Over Budget" : budgetStatus === "warning" ? "Near Limit" : "Budget Secured"}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="relative mt-8">
            <div className="flex justify-between text-xs text-neutral-400 font-medium mb-2.5">
              <span>Committed: ₹{estimatedCost.toLocaleString()}</span>
              <span>{spentPercentage}% Used</span>
            </div>
            <div className="w-full bg-neutral-800 h-3 rounded-full overflow-hidden border border-neutral-700 p-[1px]">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  budgetStatus === "danger" ? "bg-danger-500" : budgetStatus === "warning" ? "bg-warning-500" : "bg-primary-400"
                }`}
                style={{ width: `${spentPercentage}%` }}
                role="progressbar"
                aria-valuenow={spentPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Budget usage"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-7 pt-5 border-t border-neutral-800 text-sm relative">
            <div className="border-r border-neutral-800 pr-2">
              <span className="text-[10px] text-neutral-400 font-mono block">Estimated Costs</span>
              <span className="text-base font-bold text-neutral-200 mt-1 block">₹{estimatedCost.toLocaleString()}</span>
            </div>
            <div className="pl-2">
              <span className="text-[10px] text-neutral-400 font-mono block">Unspent Balance</span>
              <span className="text-base font-extrabold text-primary-400 mt-1 block">₹{remainingBudget.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h4 className="font-semibold text-neutral-900">Spending by Category</h4>
              <p className="text-xs text-neutral-500 mt-0.5">Live tracked transport and activity transactions</p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="btn btn-secondary btn-sm gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Manual
            </button>
          </div>

          {/* Category Chart */}
          {totalByCategory > 0 && (
            <div className="mb-6 h-40 flex items-end justify-center gap-3 px-2">
              {CATEGORIES.map((cat) => {
                const value = categoryTotals[cat] || 0;
                const percentage = totalByCategory > 0 ? (value / totalByCategory) * 100 : 0;
                const config = CATEGORY_CONFIG[cat];
                const height = Math.max(4, (percentage / 100) * 140);
                return (
                  <div key={cat} className="flex-1 flex flex-col items-center gap-2" style={{ maxWidth: "50px" }}>
                    <div
                      className="w-full rounded-t-lg transition-all duration-700 ease-out"
                      style={{
                        backgroundColor: `var(--color-${config.color}-500)`,
                        height: `${height}px`,
                        minHeight: "4px",
                      }}
                      title={`${cat}: ₹${value.toLocaleString()} (${percentage.toFixed(0)}%)`}
                    />
                    <span className="text-[10px] font-medium text-neutral-600">{cat}</span>
                    <span className="text-[10px] font-bold text-neutral-900">₹{value.toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          )}

          {showAddForm && (
            <form onSubmit={handleManualAdd} className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 mb-5 space-y-4 animate-in">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="label">Expense label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Coffee at Majestic"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Cost (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="Amount"
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="label">Category</label>
                <select
                  value={manualCategory}
                  onChange={(e: any) => setManualCategory(e.target.value)}
                  className="input"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus className="w-3.5 h-3.5" />
                  Save Entry
                </button>
              </div>
            </form>
          )}

          {/* Expense List */}
          <div className="max-h-[300px] overflow-y-auto pr-1">
            {expenses.length === 0 ? (
              <div className="text-center py-10 bg-neutral-50 rounded-2xl border-2 border-dashed border-neutral-200">
                <Receipt className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                <p className="text-neutral-500 text-sm">No transactions recorded yet</p>
                <p className="text-neutral-400 text-xs mt-1">Book activities or add manual entries to track spending</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between p-3 bg-neutral-50/50 border border-neutral-200 hover:border-neutral-300 rounded-2xl transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${CATEGORY_CONFIG[exp.category as keyof typeof CATEGORY_CONFIG]?.bg || "bg-neutral-100"}`}>
                        {(() => {
                          const config = CATEGORY_CONFIG[exp.category as keyof typeof CATEGORY_CONFIG];
                          if (config?.icon) {
                            return <config.icon className={`w-4 h-4 ${config?.text || "text-neutral-600"}`} />;
                          }
                          return null;
                        })()}
                      </div>
                      <div>
                        <h5 className="text-sm font-semibold text-neutral-900">{exp.title}</h5>
                        <p className="text-[10px] text-neutral-500 font-mono">{exp.category} · {exp.paymentMethod}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-neutral-900">₹{exp.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: AI Budget Optimizer */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        <div className="card card-elevated p-6 flex-1 flex flex-col" style={{ background: "linear-gradient(135deg, var(--color-primary-25) 0%, var(--color-neutral-50) 100%)" }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-600" />
            </div>
            <h4 className="font-display font-extrabold text-neutral-900">AI Budget Optimizer</h4>
          </div>
          <p className="text-xs text-neutral-600 leading-relaxed mb-5">
            Specialized budget agents evaluate your schedule in real-time, finding cheaper alternatives that match your preferences.
          </p>

          <div className="flex-1 flex flex-col">
            {suggestions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white rounded-2xl border-2 border-dashed border-neutral-200">
                <PiggyBank className="w-12 h-12 text-primary-300 mb-3" />
                <p className="font-semibold text-neutral-900">Budget fully optimized!</p>
                <p className="text-sm text-neutral-500 mt-1">No cheaper alternatives found for this itinerary.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto max-h-[400px] pr-1 space-y-3">
                {suggestions.map((sug, idx) => {
                  const isLoading = savingsLoading === sug.suggestionText;
                  const savings = sug.originalCost - sug.optimizedCost;
                  const savingsPct = Math.round((savings / sug.originalCost) * 100);

                  return (
                    <div
                      key={idx}
                      className={`card p-4 transition-all ${
                        sug.isApplied
                          ? "bg-neutral-50 border-neutral-200 opacity-60"
                          : "bg-white border-primary-100 hover:border-primary-200"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="badge bg-primary-50 border-primary-100 text-primary-700">
                          {sug.itemCategory} Save
                        </span>
                        {!sug.isApplied && (
                          <span className="font-extrabold text-primary-600 flex items-center gap-1">
                            <TrendingDown className="w-3.5 h-3.5" />
                            Save ₹{savings.toLocaleString()} ({savingsPct}%)
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-neutral-600 mt-2 leading-relaxed font-medium">
                        {sug.suggestionText}
                      </p>

                      <div className="mt-3.5 flex items-center justify-between gap-4 pt-3 border-t border-neutral-200">
                        <span className="text-[10px] font-mono text-neutral-500 block">
                          Swap → {sug.alternativeItemName}
                        </span>

                        {sug.isApplied ? (
                          <span className="badge badge-success gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Applied
                          </span>
                        ) : (
                          <button
                            onClick={() => onApplySavings(sug.suggestionText)}
                            disabled={isLoading}
                            className="btn btn-primary btn-sm gap-1.5"
                          >
                            {isLoading ? (
                              <>
                                <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-transparent rounded-full animate-spin" />
                                Applying…
                              </>
                            ) : (
                              <>
                                <TrendingDown className="w-3.5 h-3.5" />
                                Apply
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Total Savings */}
            <div className="mt-4 p-4 bg-white border border-neutral-200 rounded-2xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                <PiggyBank className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="text-[10px] text-neutral-500 font-mono uppercase tracking-wide">Total Savings Accrued</p>
                <p className="font-display font-bold text-neutral-900">
                  ₹{suggestions.filter((s) => s.isApplied).reduce((sum, item) => sum + (item.originalCost - item.optimizedCost), 0).toLocaleString()} Saved
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}