"use client"

/**
 * Two toolbar filters: a receivables balance filter with presets and integer VND
 * amounts, and a signed decimal filter allowing negative values and two fraction digits.
 */

import * as React from "react"

import {
  type MoneyRange,
  MoneyRangeFilter,
  type MoneyRangePreset,
} from "@/components/money-range-filter"

const LABELS = {
  from: "From",
  to: "To",
  apply: "Apply",
  clear: "Clear",
  invalidRange: "Minimum cannot exceed maximum",
}

const BALANCE_PRESETS: MoneyRangePreset[] = [
  { label: "Under 1M", value: { max: "1000000" } },
  { label: "1M – 5M", value: { min: "1000000", max: "5000000" } },
  { label: "Over 5M", value: { min: "5000000" } },
]

export function MoneyRangeFilterDemo() {
  const [balance, setBalance] = React.useState<MoneyRange>({})
  const [creditLimit, setCreditLimit] = React.useState<MoneyRange>({
    min: "-500.00",
    max: "10000.50",
  })

  return (
    <div className="flex flex-wrap items-center gap-3">
      <MoneyRangeFilter
        value={balance}
        onValueChange={setBalance}
        label="Balance"
        presets={BALANCE_PRESETS}
        labels={LABELS}
      />
      <MoneyRangeFilter
        value={creditLimit}
        onValueChange={setCreditLimit}
        label="Credit limit"
        allowNegative
        fractionDigits={2}
        labels={LABELS}
      />
    </div>
  )
}
