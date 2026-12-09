/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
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
  const [manualCategory, setManualCategory] = useState<"Food" | "Shopping" | "Hotel" | "Transport" | "Tickets" | "Other">("Food");
  const [showAddForm, setShowAddForm] = useState(false);

  const spentPercentage = Math.min(100, Math.round((estimatedCost / totalBudget) * 100));

  // Category Aggregation
  const categories = ["Food", "Hotel", "Transport", "Tickets", "Shopping", "Other"] as const;
  const categoryTotals = categories.reduce((acc, cat) => {
    const sum = expenses
      .filter((e) => e.category === cat)
      .reduce((s, item) => s + item.amount, 0);
    acc[cat] = sum;
    return acc;
  }, {} as Record<string, number>);

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle || !manualAmount) return;
    onAddManualExpense(manualTitle, Number(manualAmount), manualCategory);
    setManualTitle("");
    setManualAmount("");
    setShowAddForm(false);
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "Food":
        return "bg-orange-500";
      case "Hotel":
        return "bg-sky-500";
      case "Transport":
        return "bg-indigo-500";
      case "Tickets":
        return "bg-primary-500";
      case "Shopping":
        return "bg-pink-500";
      default:
        return "bg-slate-500";
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Financial Meters HUD (Left Columns) */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Core Wallet Indicator Card */}
        <div className="bg-secondary-900 border border-secondary-700 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-secondary-800 border border-secondary-700 rounded-2xl flex items-center justify-center">
                <Wallet className="w-5.5 h-5.5 text-primary-400" />
              </div>
              <div>
                <h4 className="text-slate-400 text-xs font-mono tracking-wider uppercase">Active Wallet Limit</h4>
                <p className="text-2xl font-extrabold tracking-tight mt-0.5">₹{totalBudget}</p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 block font-mono">Status</span>
              <span className="text-xs font-bold text-primary-400 bg-primary-950/60 border border-primary-900 px-2.5 py-0.5 rounded-full mt-1.5 inline-block">
                Budget Secured
              </span>
            </div>
          </div>

          {/* Slider Progress Bar */}
          <div className="mt-8">
            <div className="flex justify-between text-xs text-slate-400 font-medium mb-2.5">
              <span>Expenses Committed: ₹{estimatedCost}</span>
              <span>{spentPercentage}% Spent</span>
            </div>
            <div className="w-full bg-secondary-800 h-3 rounded-full overflow-hidden border border-secondary-700 p-[1px]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${spentPercentage > 90 ? "bg-red-500" : spentPercentage > 75 ? "bg-amber-500" : "bg-primary-400"}`}
                style={{ width: `${spentPercentage}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-7 pt-5 border-t border-secondary-800 text-sm">
            <div className="border-r border-secondary-800 pr-2">
              <span className="text-[10px] text-slate-400 font-mono block">Estimated Costs</span>
              <span className="text-base font-bold text-slate-200 mt-1 block">₹{estimatedCost}</span>
            </div>
            <div className="pl-2">
              <span className="text-[10px] text-slate-400 font-mono block">Unspent Balance</span>
              <span className="text-base font-extrabold text-primary-400 mt-1 block">₹{remainingBudget}</span>
            </div>
          </div>
        </div>

        {/* Expenses ledger log list */}
        <div className="bg-white border border-slate-150/60 rounded-3xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h4 className="text-base font-bold text-secondary-800">Expense Ledger</h4>
              <p className="text-xs text-slate-500">Live tracked transport and activity transactions</p>
            </div>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-3.5 py-1.5 rounded-xl bg-secondary-900 hover:bg-secondary-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Manual
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleManualAdd} className="bg-slate-50 border border-slate-150 rounded-2xl p-4.5 mb-5 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Expense Label</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Coffee at Majestic"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-secondary-700 focus:outline-none focus:ring-1 focus:ring-secondary-800"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Cost (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="INR amount"
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-secondary-700 focus:outline-none focus:ring-1 focus:ring-secondary-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Category</label>
                  <select
                    value={manualCategory}
                    onChange={(e: any) => setManualCategory(e.target.value)}
                    className="px-3 py-1 bg-white border border-slate-200 rounded-xl text-xs text-secondary-700 focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-primary-500 hover:bg-primary-600 text-secondary-900 font-bold rounded-xl text-xs shadow-sm"
                  >
                    Save Entry
                  </button>
                </div>
              </div>
            </form>
          )}

          {expenses.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
              No transactions recorded yet. Commit a booking to update the ledger.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-[220px] overflow-y-auto pr-1">
              {expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 rounded-2xl transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-2.5 h-2.5 rounded-full ${getCategoryColor(exp.category)}`} />
                    <div>
                      <h5 className="text-xs font-bold text-secondary-700">{exp.title}</h5>
                      <p className="text-[9px] text-slate-400 font-mono">{exp.category} • {exp.paymentMethod}</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-secondary-700">₹{exp.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Budget Optimization suggestions list (Right Column - Spans 5 columns) */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        <div className="bg-primary-950/15 border border-primary-900/15 rounded-3xl p-6 shadow-sm flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-primary-600 fill-primary-100" />
              <h4 className="text-base font-extrabold text-secondary-800">AI Budget Optimizer</h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Specialized budget agents evaluate your schedule in real-time, removing high-cost alternatives to align with your caps.
            </p>

            <div className="flex flex-col gap-3.5 mt-5">
              {suggestions.length === 0 ? (
                <div className="text-center p-5 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-500 text-xs">
                  Your budget is fully optimized for this route! No suggestions.
                </div>
              ) : (
                suggestions.map((sug, idx) => {
                  const isLoading = savingsLoading === sug.suggestionText;
                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border transition-all ${
                        sug.isApplied
                          ? "bg-slate-50 border-slate-200 opacity-60"
                          : "bg-white border-primary-100 hover:border-primary-200 shadow-sm"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[9px] font-mono uppercase bg-primary-50 border border-primary-100 px-2 py-0.5 rounded-md text-primary-700 font-bold">
                          {sug.itemCategory} Save
                        </span>
                        {!sug.isApplied && (
                          <span className="text-xs font-extrabold text-primary-600">
                            Save ₹{sug.originalCost - sug.optimizedCost}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 font-medium mt-2 leading-relaxed">
                        {sug.suggestionText}
                      </p>

                      <div className="mt-3.5 flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
                        <span className="text-[10px] text-slate-400 font-mono block">
                          Swap ➜ {sug.alternativeItemName}
                        </span>

                        {sug.isApplied ? (
                          <span className="text-[10px] text-primary-700 font-extrabold flex items-center gap-1 bg-primary-50 border border-primary-100 px-2 py-1 rounded-lg">
                            <Check className="w-3.5 h-3.5" /> Applied
                          </span>
                        ) : (
                          <button
                            onClick={() => onApplySavings(sug.suggestionText)}
                            disabled={isLoading}
                            className="px-3 py-1.5 bg-primary-500 hover:bg-primary-600 text-secondary-900 font-bold rounded-xl text-[10px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            {isLoading ? (
                              <span className="w-3 h-3 border-2 border-secondary-900 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <>
                                <TrendingDown className="w-3 h-3" />
                                Apply Cut
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-6 p-3.5 bg-white border border-slate-150/60 rounded-2xl flex items-center gap-3">
            <PiggyBank className="w-5 h-5 text-primary-600 shrink-0" />
            <div>
              <p className="text-[10px] text-slate-500 font-mono">Total Savings Accrued</p>
              <p className="text-sm font-extrabold text-secondary-700">
                ₹{suggestions.filter((s) => s.isApplied).reduce((sum, item) => sum + (item.originalCost - item.optimizedCost), 0)} Saved
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
