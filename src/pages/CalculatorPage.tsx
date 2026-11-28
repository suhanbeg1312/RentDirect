import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { calculateRentalBudget, formatINR } from '../shared/housingUtils.ts';
import type { RentalCostInputs } from '../shared/types.ts';

interface CalculatorPageProps {
  initialPropertyId?: string;
}

const DEFAULT_INPUTS: RentalCostInputs = {
  monthlyRent: 9500,
  food: 3500,
  electricity: 1100,
  maintenance: 400,
  internet: 0,
  transport: 800,
  otherExpenses: 500,
  securityDeposit: 9500,
  oneTimeMovingCosts: 2000,
};

export function CalculatorPage({ initialPropertyId }: CalculatorPageProps) {
  const { properties } = useApp();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    initialPropertyId || '',
  );
  const [inputs, setInputs] = useState<RentalCostInputs>(DEFAULT_INPUTS);

  useEffect(() => {
    if (!selectedPropertyId) return;
    const prop = properties.find((p) => p.propertyId === selectedPropertyId);
    if (!prop) return;
    setInputs((prev) => ({
      ...prev,
      monthlyRent: prop.monthlyRent.amount ?? 0,
      food: prop.foodCharges.amount ?? 0,
      electricity: prop.electricityCharges.amount ?? 0,
      maintenance: prop.maintenanceCharges.amount ?? 0,
      internet: prop.internetCharges.amount ?? 0,
      securityDeposit: prop.securityDeposit.amount ?? 0,
    }));
  }, [properties, selectedPropertyId]);

  const breakdown = calculateRentalBudget(inputs);

  const updateField = (key: keyof RentalCostInputs, raw: string) => {
    const num = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    setInputs((prev) => ({ ...prev, [key]: num }));
  };

  const recurringItems = [
    { key: 'monthlyRent' as const, label: 'Monthly Rent', color: 'bg-teal-700' },
    { key: 'food' as const, label: 'Food & Meals', color: 'bg-teal-500' },
    { key: 'electricity' as const, label: 'Electricity', color: 'bg-amber-500' },
    { key: 'maintenance' as const, label: 'Maintenance', color: 'bg-[#9b5c71]' },
    { key: 'internet' as const, label: 'Internet / Wi-Fi', color: 'bg-teal-300' },
    { key: 'transport' as const, label: 'Campus Transport', color: 'bg-[#734a58]' },
    { key: 'otherExpenses' as const, label: 'Other Monthly Costs', color: 'bg-[#563843]' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
            Smart Rental Cost Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Estimate your true recurring monthly cost, first-month cash outlay,
            and annual living expense. Refundable security deposits are separated
            from monthly recurring expenses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Pre-fill from listing"
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
          >
            <option value="">Custom values / Pre-fill from PG...</option>
            {properties
              .filter((p) => p.listingStatus === 'approved')
              .map((p) => (
                <option key={p.propertyId} value={p.propertyId}>
                  {p.propertyName} ({p.city})
                </option>
              ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setSelectedPropertyId('');
              setInputs(DEFAULT_INPUTS);
            }}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 text-sm font-medium text-slate-700 bg-[#1e0e15] border border-slate-300 hover:border-teal-400 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-7 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Recurring Expenses (INR / month)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust any value below — totals update instantaneously.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recurringItems.map((item) => (
              <div key={item.key} className="space-y-1.5">
                <label
                  htmlFor={`calc-${item.key}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  {item.label}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-slate-400">
                    ₹
                  </span>
                  <input
                    id={`calc-${item.key}`}
                    type="number"
                    min={0}
                    step={100}
                    value={inputs[item.key]}
                    onChange={(e) => updateField(item.key, e.target.value)}
                    className="w-full h-10 pl-7 pr-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                One-Time Upfront &amp; Refundable Outlay
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Included in first-month cash required, excluded from annual
                recurring living cost.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="calc-securityDeposit"
                  className="block text-xs font-medium text-slate-700"
                >
                  Security Deposit (Refundable)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-slate-400">
                    ₹
                  </span>
                  <input
                    id="calc-securityDeposit"
                    type="number"
                    min={0}
                    step={500}
                    value={inputs.securityDeposit}
                    onChange={(e) =>
                      updateField('securityDeposit', e.target.value)
                    }
                    className="w-full h-10 pl-7 pr-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="calc-oneTimeMovingCosts"
                  className="block text-xs font-medium text-slate-700"
                >
                  One-Time Moving &amp; Setup Costs
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-sm text-slate-400">
                    ₹
                  </span>
                  <input
                    id="calc-oneTimeMovingCosts"
                    type="number"
                    min={0}
                    step={250}
                    value={inputs.oneTimeMovingCosts}
                    onChange={(e) =>
                      updateField('oneTimeMovingCosts', e.target.value)
                    }
                    className="w-full h-10 pl-7 pr-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Output Breakdown */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[radial-gradient(ellipse_at_top_right,_#7e1935_0%,_#380e1b_60%,_#180b10_100%)] text-[#fff6f8] rounded-2xl p-6 sm:p-7 space-y-5 shadow-[0_24px_56px_-24px_rgba(126,25,53,0.5)] border border-[#5e2239]">
            <div>
              <span className="text-xs text-[#fce3eb]">
                Monthly Recurring Expense
              </span>
              <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#fff6f8]">
                {formatINR(breakdown.monthlyRecurring)}
                <span className="text-sm font-normal text-[#fce3eb]"> / month</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15">
              <div>
                <span className="text-xs text-[#fce3eb]">
                  One-Time Upfront Total
                </span>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums">
                  {formatINR(breakdown.oneTimeUpfront)}
                </p>
                <span className="text-xs text-[#f7b9cc]">
                  Includes {formatINR(inputs.securityDeposit)} refundable deposit
                </span>
              </div>

              <div>
                <span className="text-xs text-[#fce3eb]">
                  Estimated First-Month Budget
                </span>
                <p className="mt-0.5 text-xl font-semibold font-mono tabular-nums text-[#f0c987]">
                  {formatINR(breakdown.firstMonthBudget)}
                </p>
                <span className="text-xs text-[#f7b9cc]">
                  Month 1 recurring + upfront
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between">
              <span className="text-sm text-[#ecd8df]">
                Estimated Annual Recurring Cost (12×)
              </span>
              <span className="text-xl font-bold font-mono tabular-nums">
                {formatINR(breakdown.annualRecurring)}
              </span>
            </div>
          </div>

          {/* Visual Monthly Proportion Breakdown */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Where Your Monthly Budget Goes
            </h3>

            {/* Stacked proportion bar */}
            <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 flex">
              {breakdown.monthlyRecurring > 0 &&
                recurringItems.map((item) => {
                  const val = inputs[item.key];
                  if (val <= 0) return null;
                  const pct = (val / breakdown.monthlyRecurring) * 100;
                  return (
                    <div
                      key={item.key}
                      className={item.color}
                      style={{ width: `${pct}%` }}
                      title={`${item.label}: ${formatINR(val)} (${Math.round(pct)}%)`}
                    />
                  );
                })}
            </div>

            <ul className="space-y-2.5 pt-1">
              {recurringItems.map((item) => {
                const val = inputs[item.key];
                const pct =
                  breakdown.monthlyRecurring > 0
                    ? Math.round((val / breakdown.monthlyRecurring) * 100)
                    : 0;
                return (
                  <li
                    key={item.key}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2.5 text-slate-700">
                      <span
                        className={`w-2.5 h-2.5 rounded-sm ${item.color} shrink-0`}
                      />
                      <span>{item.label}</span>
                    </div>
                    <div className="font-mono tabular-nums text-slate-900">
                      {formatINR(val)}{' '}
                      <span className="text-xs text-slate-500">({pct}%)</span>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="pt-3 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              Note: Refundable security deposit ({formatINR(inputs.securityDeposit)})
              is excluded from recurring monthly and 12-month totals because it is
              returned upon move-out subject to agreed condition terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
