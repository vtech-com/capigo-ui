"use client"

/**
 * A toolbar filter for picking an exact decimal-string money range.
 * Never converts amounts to floats: validation compares decimal strings directly.
 * All visible copy and formatting come from props.
 */

import { ChevronDown } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type MoneyRange = {
  min?: string
  max?: string
}

type MoneyRangePreset = {
  label: string
  value: MoneyRange
}

type MoneyRangeFilterLabels = {
  from: string
  to: string
  apply: string
  clear: string
  invalidRange: string
}

type MoneyRangeFilterClassNames = {
  trigger?: string
  content?: string
  input?: string
  preset?: string
}

type MoneyRangeFilterProps = {
  value: MoneyRange
  onValueChange: (next: MoneyRange) => void
  label: string
  presets?: readonly MoneyRangePreset[]
  allowNegative?: boolean
  fractionDigits?: number
  formatAmount?: (decimal: string) => string
  labels: MoneyRangeFilterLabels
  className?: string
  classNames?: MoneyRangeFilterClassNames
  disabled?: boolean
}

type ParsedDecimal = {
  negative: boolean
  intPart: string
  fracPart: string
}

function parseDecimalForCompare(value: string): ParsedDecimal {
  const negative = value.startsWith("-")
  const unsigned = negative ? value.slice(1) : value
  const [rawInt = "", rawFrac = ""] = unsigned.split(".")
  const intPart = rawInt.replace(/^0+/, "") || "0"
  const fracPart = rawFrac.replace(/0+$/, "")
  const isZero = intPart === "0" && fracPart === ""
  return { negative: isZero ? false : negative, intPart, fracPart }
}

/**
 * Compares two plain decimal strings without converting to `number`:
 * sign, then integer length, then lexicographic integer, then fraction.
 */
function compareDecimalStrings(a: string, b: string): -1 | 0 | 1 {
  const left = parseDecimalForCompare(a)
  const right = parseDecimalForCompare(b)

  if (left.negative !== right.negative) {
    return left.negative ? -1 : 1
  }

  let magCmp: -1 | 0 | 1 = 0
  if (left.intPart.length !== right.intPart.length) {
    magCmp = left.intPart.length < right.intPart.length ? -1 : 1
  } else if (left.intPart !== right.intPart) {
    magCmp = left.intPart < right.intPart ? -1 : 1
  } else if (left.fracPart !== right.fracPart) {
    magCmp = left.fracPart < right.fracPart ? -1 : 1
  }

  if (magCmp === 0) return 0
  return left.negative ? (magCmp === 1 ? -1 : 1) : magCmp
}

function groupInteger(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
}

/** Default formatter: groups thousands by `.` with no currency symbol. */
function defaultFormatAmount(decimal: string): string {
  const negative = decimal.startsWith("-")
  const unsigned = negative ? decimal.slice(1) : decimal
  const [intPart = "", fracPart] = unsigned.split(".")
  const grouped = groupInteger(intPart)
  const body = fracPart !== undefined ? `${grouped},${fracPart}` : grouped
  return negative ? `-${body}` : body
}

function formatRangeForInput(
  decimal: string | undefined,
  allowNegative: boolean,
  fractionDigits: number,
): string {
  if (!decimal) return ""
  const negative = allowNegative && decimal.startsWith("-")
  const unsigned = decimal.startsWith("-") ? decimal.slice(1) : decimal
  const [rawInt = "", rawFrac = ""] = unsigned.split(".")
  const intDigits = rawInt.replace(/\D/g, "")
  const maxFrac = Math.max(0, Math.floor(fractionDigits))
  const fracDigits = maxFrac > 0 ? rawFrac.replace(/\D/g, "").slice(0, maxFrac) : ""
  if (!intDigits && !fracDigits) return ""
  const grouped = groupInteger(intDigits || "0")
  const body = fracDigits ? `${grouped},${fracDigits}` : grouped
  return negative ? `-${body}` : body
}

function findDecimalSeparatorIndex(
  raw: string,
  prevFormatted: string,
  selectionStart: number,
  maxFrac: number,
): number {
  if (maxFrac <= 0) return -1
  const commaIdx = raw.indexOf(",")
  if (commaIdx !== -1) return commaIdx

  const dotIndices: number[] = []
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === ".") dotIndices.push(i)
  }
  if (dotIndices.length === 0) return -1

  let prevDotCount = 0
  for (let i = 0; i < prevFormatted.length; i++) {
    if (prevFormatted[i] === ".") prevDotCount++
  }

  // Only treat `.` as a decimal separator when a new `.` was typed or pasted.
  if (dotIndices.length <= prevDotCount) return -1
  if (dotIndices.length === 1) return dotIndices[0] ?? -1
  if (prevDotCount > 0 && dotIndices.length === prevDotCount + 1) {
    if (selectionStart > 0 && raw[selectionStart - 1] === ".") {
      return selectionStart - 1
    }
    return dotIndices[dotIndices.length - 1] ?? -1
  }
  return -1
}

type InputFormatResult = {
  formatted: string
  caret: number
}

function formatInputWithCaret(
  raw: string,
  prevFormatted: string,
  selectionStart: number,
  allowNegative: boolean,
  fractionDigits: number,
): InputFormatResult {
  const maxFrac = Math.max(0, Math.floor(fractionDigits))
  const decimalIdx = findDecimalSeparatorIndex(raw, prevFormatted, selectionStart, maxFrac)

  let negative = false
  let intDigits = ""
  let hasDecimal = false
  let fracDigits = ""
  let meaningfulBeforeCaret = 0

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch === undefined) continue
    const beforeCaret = i < selectionStart

    if (ch === "-" && allowNegative && !negative && intDigits === "" && !hasDecimal) {
      negative = true
      if (beforeCaret) meaningfulBeforeCaret++
      continue
    }

    if (i === decimalIdx) {
      hasDecimal = true
      if (beforeCaret) meaningfulBeforeCaret++
      continue
    }

    if (ch >= "0" && ch <= "9") {
      if (!hasDecimal) {
        intDigits += ch
        if (beforeCaret) meaningfulBeforeCaret++
      } else if (fracDigits.length < maxFrac) {
        fracDigits += ch
        if (beforeCaret) meaningfulBeforeCaret++
      }
    }
  }

  const groupedInt = groupInteger(intDigits)
  const formatted = `${negative ? "-" : ""}${groupedInt}${hasDecimal ? `,${fracDigits}` : ""}`

  let caret = 0
  if (meaningfulBeforeCaret > 0) {
    let seen = 0
    for (let i = 0; i < formatted.length; i++) {
      if (formatted[i] !== ".") {
        seen++
        if (seen === meaningfulBeforeCaret) {
          caret = i + 1
          break
        }
      }
    }
  }

  return { formatted, caret }
}

function parseDraftToDecimal(formatted: string): string | undefined {
  if (!formatted) return undefined
  const negative = formatted.startsWith("-")
  const unsigned = negative ? formatted.slice(1) : formatted
  const [rawInt = "", rawFrac = ""] = unsigned.split(",")
  const intDigits = rawInt.replace(/\./g, "")
  const fracDigits = rawFrac

  if (!intDigits && !fracDigits) return undefined
  const normInt = intDigits.replace(/^0+/, "") || "0"
  const isZero = normInt === "0" && (fracDigits === "" || /^0+$/.test(fracDigits))
  const sign = negative && !isZero ? "-" : ""
  return fracDigits ? `${sign}${normInt}.${fracDigits}` : `${sign}${normInt}`
}

function buildSummary(
  label: string,
  value: MoneyRange,
  formatAmount: (decimal: string) => string,
): string {
  const hasMin = value.min !== undefined && value.min !== ""
  const hasMax = value.max !== undefined && value.max !== ""

  if (hasMin && hasMax) {
    return `${label}: ${formatAmount(value.min as string)} – ${formatAmount(value.max as string)}`
  }
  if (hasMin) {
    return `${label}: ≥ ${formatAmount(value.min as string)}`
  }
  if (hasMax) {
    return `${label}: ≤ ${formatAmount(value.max as string)}`
  }
  return label
}

function MoneyRangeFilter({
  value,
  onValueChange,
  label,
  presets,
  allowNegative = false,
  fractionDigits = 0,
  formatAmount = defaultFormatAmount,
  labels,
  className,
  classNames,
  disabled = false,
}: MoneyRangeFilterProps) {
  const [open, setOpen] = React.useState(false)
  const [minDraft, setMinDraft] = React.useState("")
  const [maxDraft, setMaxDraft] = React.useState("")

  const fromId = React.useId()
  const toId = React.useId()
  const errorId = React.useId()

  const fromRef = React.useRef<HTMLInputElement>(null)
  const toRef = React.useRef<HTMLInputElement>(null)
  const pendingCaret = React.useRef<{ target: "min" | "max"; pos: number } | null>(null)

  React.useLayoutEffect(() => {
    if (!pendingCaret.current) return
    const { target, pos } = pendingCaret.current
    pendingCaret.current = null
    const input = target === "min" ? fromRef.current : toRef.current
    input?.setSelectionRange(pos, pos)
  })

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled && nextOpen) return
    if (nextOpen) {
      setMinDraft(formatRangeForInput(value.min, allowNegative, fractionDigits))
      setMaxDraft(formatRangeForInput(value.max, allowNegative, fractionDigits))
    }
    setOpen(nextOpen)
  }

  const parsedMin = parseDraftToDecimal(minDraft)
  const parsedMax = parseDraftToDecimal(maxDraft)
  const isInvalid = Boolean(
    parsedMin !== undefined &&
      parsedMax !== undefined &&
      compareDecimalStrings(parsedMin, parsedMax) > 0,
  )

  const handleDraftChange =
    (field: "min" | "max") => (event: React.ChangeEvent<HTMLInputElement>) => {
      const prev = field === "min" ? minDraft : maxDraft
      const raw = event.target.value
      const selectionStart = event.target.selectionStart ?? raw.length
      const { formatted, caret } = formatInputWithCaret(
        raw,
        prev,
        selectionStart,
        allowNegative,
        fractionDigits,
      )
      pendingCaret.current = { target: field, pos: caret }
      if (field === "min") {
        setMinDraft(formatted)
      } else {
        setMaxDraft(formatted)
      }
    }

  const handlePresetClick = (preset: MoneyRangePreset) => {
    setMinDraft(formatRangeForInput(preset.value.min, allowNegative, fractionDigits))
    setMaxDraft(formatRangeForInput(preset.value.max, allowNegative, fractionDigits))
  }

  const handleApply = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isInvalid) return
    const next: MoneyRange = {}
    if (parsedMin !== undefined) next.min = parsedMin
    if (parsedMax !== undefined) next.max = parsedMax
    onValueChange(next)
    setOpen(false)
  }

  const handleClear = () => {
    setMinDraft("")
    setMaxDraft("")
    onValueChange({})
    setOpen(false)
  }

  const summary = buildSummary(label, value, formatAmount)
  const inputMode = fractionDigits > 0 ? "decimal" : "numeric"

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          data-slot="money-range-filter-trigger"
          className={cn("justify-between gap-2 font-normal", className, classNames?.trigger)}
        >
          <span className="truncate">{summary}</span>
          <ChevronDown aria-hidden="true" className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("w-72", classNames?.content)}
      >
        <form onSubmit={handleApply} className="flex flex-col gap-3">
          {presets && presets.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" data-slot="money-range-filter-presets">
              {presets.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  variant="outline"
                  size="xs"
                  className={cn(classNames?.preset)}
                  onClick={() => handlePresetClick(preset)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={fromId}>{labels.from}</Label>
              <Input
                ref={fromRef}
                id={fromId}
                type="text"
                inputMode={inputMode}
                value={minDraft}
                onChange={handleDraftChange("min")}
                aria-invalid={isInvalid || undefined}
                aria-describedby={isInvalid ? errorId : undefined}
                className={cn("tabular-nums", classNames?.input)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={toId}>{labels.to}</Label>
              <Input
                ref={toRef}
                id={toId}
                type="text"
                inputMode={inputMode}
                value={maxDraft}
                onChange={handleDraftChange("max")}
                aria-invalid={isInvalid || undefined}
                aria-describedby={isInvalid ? errorId : undefined}
                className={cn("tabular-nums", classNames?.input)}
              />
            </div>
          </div>

          {isInvalid ? (
            <p
              id={errorId}
              role="alert"
              data-slot="money-range-filter-error"
              className="text-xs text-destructive"
            >
              {labels.invalidRange}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              {labels.clear}
            </Button>
            <Button type="submit" size="sm" disabled={isInvalid}>
              {labels.apply}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

export {
  compareDecimalStrings,
  MoneyRangeFilter,
  type MoneyRange,
  type MoneyRangeFilterClassNames,
  type MoneyRangeFilterLabels,
  type MoneyRangeFilterProps,
  type MoneyRangePreset,
}
