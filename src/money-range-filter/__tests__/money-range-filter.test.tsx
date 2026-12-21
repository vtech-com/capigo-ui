import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import {
  compareDecimalStrings,
  type MoneyRange,
  MoneyRangeFilter,
  type MoneyRangeFilterProps,
  type MoneyRangePreset,
} from "@/components/money-range-filter"

const LABELS = {
  from: "From",
  to: "To",
  apply: "Apply",
  clear: "Clear",
  invalidRange: "Minimum cannot exceed maximum",
}

const PRESETS: MoneyRangePreset[] = [
  { label: "Under 1M", value: { max: "1000000" } },
  { label: "1M – 5M", value: { min: "1000000", max: "5000000" } },
  { label: "Over 5M", value: { min: "5000000" } },
]

function renderFilter(props: Partial<MoneyRangeFilterProps> = {}) {
  const onValueChange = vi.fn<(next: MoneyRange) => void>()
  const view = render(
    <MoneyRangeFilter
      value={{}}
      onValueChange={onValueChange}
      label="Balance"
      labels={LABELS}
      {...props}
    />,
  )
  return {
    ...view,
    onValueChange,
    trigger: () => screen.getByRole("button", { name: /^Balance/ }),
  }
}

function openFilter(props: Partial<MoneyRangeFilterProps> = {}) {
  const result = renderFilter(props)
  fireEvent.click(result.trigger())
  return {
    ...result,
    fromInput: () => screen.getByLabelText("From") as HTMLInputElement,
    toInput: () => screen.getByLabelText("To") as HTMLInputElement,
    applyButton: () => screen.getByRole("button", { name: "Apply" }),
    clearButton: () => screen.getByRole("button", { name: "Clear" }),
  }
}

describe("compareDecimalStrings", () => {
  it("compares positive integers of different and equal lengths", () => {
    expect(compareDecimalStrings("9", "10")).toBe(-1)
    expect(compareDecimalStrings("10", "9")).toBe(1)
    expect(compareDecimalStrings("1000", "1000")).toBe(0)
    expect(compareDecimalStrings("0010", "10")).toBe(0)
    expect(
      compareDecimalStrings("99999999999999999999999999", "100000000000000000000000000"),
    ).toBe(-1)
  })

  it("compares negative numbers and signs", () => {
    expect(compareDecimalStrings("-1", "0")).toBe(-1)
    expect(compareDecimalStrings("0", "-1")).toBe(1)
    expect(compareDecimalStrings("-10", "-2")).toBe(-1)
    expect(compareDecimalStrings("-2", "-10")).toBe(1)
    expect(compareDecimalStrings("-5", "-5")).toBe(0)
    expect(compareDecimalStrings("-0", "0")).toBe(0)
    expect(compareDecimalStrings("-0.00", "0.0")).toBe(0)
  })

  it("compares fractions accurately without float conversion", () => {
    expect(compareDecimalStrings("1.5", "1.45")).toBe(1)
    expect(compareDecimalStrings("1.45", "1.5")).toBe(-1)
    expect(compareDecimalStrings("1.50", "1.5")).toBe(0)
    expect(compareDecimalStrings("0.05", "0.5")).toBe(-1)
    expect(compareDecimalStrings("-1.5", "-1.45")).toBe(-1)
    expect(compareDecimalStrings("-1.45", "-1.5")).toBe(1)
    expect(compareDecimalStrings("0.1", "0.2")).toBe(-1)
  })
})

describe("MoneyRangeFilter", () => {
  describe("summary text in all four states", () => {
    it("shows only the label when empty", () => {
      renderFilter({ value: {} })
      expect(screen.getByRole("button", { name: "Balance" })).toBeInTheDocument()
    })

    it("shows both ends formatted with default dot grouping", () => {
      renderFilter({ value: { min: "1000000", max: "5000000" } })
      expect(
        screen.getByRole("button", { name: "Balance: 1.000.000 – 5.000.000" }),
      ).toBeInTheDocument()
    })

    it("shows min-only state with >=", () => {
      renderFilter({ value: { min: "250000" } })
      expect(screen.getByRole("button", { name: "Balance: ≥ 250.000" })).toBeInTheDocument()
    })

    it("shows max-only state with <=", () => {
      renderFilter({ value: { max: "750000" } })
      expect(screen.getByRole("button", { name: "Balance: ≤ 750.000" })).toBeInTheDocument()
    })

    it("uses custom formatAmount when provided", () => {
      renderFilter({
        value: { min: "1000", max: "2000" },
        formatAmount: (d) => `$${d}`,
      })
      expect(screen.getByRole("button", { name: "Balance: $1000 – $2000" })).toBeInTheDocument()
    })
  })

  describe("apply, clear, discard and presets", () => {
    it("applies typed values and closes the popover", () => {
      const { fromInput, toInput, applyButton, onValueChange } = openFilter()
      fireEvent.change(fromInput(), { target: { value: "100000" } })
      fireEvent.change(toInput(), { target: { value: "500000" } })

      expect(fromInput().value).toBe("100.000")
      expect(toInput().value).toBe("500.000")

      fireEvent.click(applyButton())
      expect(onValueChange).toHaveBeenCalledWith({ min: "100000", max: "500000" })
      expect(screen.queryByLabelText("From")).not.toBeInTheDocument()
    })

    it("commits empty object on Clear and closes", () => {
      const { clearButton, onValueChange } = openFilter({
        value: { min: "1000", max: "2000" },
      })
      fireEvent.click(clearButton())
      expect(onValueChange).toHaveBeenCalledWith({})
      expect(screen.queryByLabelText("From")).not.toBeInTheDocument()
    })

    it("discards draft on Escape without committing", () => {
      const { trigger, fromInput, onValueChange } = openFilter({ value: { min: "1000" } })
      fireEvent.change(fromInput(), { target: { value: "999999" } })
      expect(fromInput().value).toBe("999.999")

      fireEvent.keyDown(fromInput(), { key: "Escape" })
      expect(onValueChange).not.toHaveBeenCalled()
      expect(screen.queryByLabelText("From")).not.toBeInTheDocument()

      fireEvent.click(trigger())
      expect((screen.getByLabelText("From") as HTMLInputElement).value).toBe("1.000")
    })

    it("fills both inputs when a preset is clicked and commits on Apply", () => {
      const { fromInput, toInput, applyButton, onValueChange } = openFilter({ presets: PRESETS })
      fireEvent.click(screen.getByRole("button", { name: "1M – 5M" }))

      expect(fromInput().value).toBe("1.000.000")
      expect(toInput().value).toBe("5.000.000")
      expect(onValueChange).not.toHaveBeenCalled()

      fireEvent.click(applyButton())
      expect(onValueChange).toHaveBeenCalledWith({ min: "1000000", max: "5000000" })
    })

    it("clears the opposite end when a one-sided preset is clicked", () => {
      const { fromInput, toInput } = openFilter({
        value: { min: "100", max: "200" },
        presets: PRESETS,
      })
      fireEvent.click(screen.getByRole("button", { name: "Under 1M" }))
      expect(fromInput().value).toBe("")
      expect(toInput().value).toBe("1.000.000")
    })
  })

  describe("validation, negatives, fractionDigits and caret stability", () => {
    it("shows error, links aria-describedby, and disables Apply when min > max", () => {
      const { fromInput, toInput, applyButton, onValueChange } = openFilter()
      fireEvent.change(fromInput(), { target: { value: "5000" } })
      fireEvent.change(toInput(), { target: { value: "1000" } })

      const error = screen.getByRole("alert")
      expect(error).toHaveTextContent(LABELS.invalidRange)
      expect(fromInput()).toHaveAttribute("aria-describedby", error.id)
      expect(toInput()).toHaveAttribute("aria-describedby", error.id)
      expect(fromInput()).toHaveAttribute("aria-invalid", "true")
      expect(toInput()).toHaveAttribute("aria-invalid", "true")
      expect(applyButton()).toBeDisabled()

      fireEvent.submit(fromInput().closest("form") as HTMLFormElement)
      expect(onValueChange).not.toHaveBeenCalled()
    })

    it("strips minus sign when allowNegative is false", () => {
      const { fromInput, applyButton, onValueChange } = openFilter({ allowNegative: false })
      fireEvent.change(fromInput(), { target: { value: "-5000" } })
      expect(fromInput().value).toBe("5.000")

      fireEvent.click(applyButton())
      expect(onValueChange).toHaveBeenCalledWith({ min: "5000" })
    })

    it("allows negative values when allowNegative is true and validates correctly", () => {
      const { fromInput, toInput, applyButton, onValueChange } = openFilter({ allowNegative: true })
      fireEvent.change(fromInput(), { target: { value: "-5000" } })
      fireEvent.change(toInput(), { target: { value: "-1000" } })

      expect(fromInput().value).toBe("-5.000")
      expect(toInput().value).toBe("-1.000")
      expect(applyButton()).toBeEnabled()

      fireEvent.click(applyButton())
      expect(onValueChange).toHaveBeenCalledWith({ min: "-5000", max: "-1000" })
    })

    it("caps decimal digits according to fractionDigits", () => {
      const { fromInput, applyButton, onValueChange } = openFilter({ fractionDigits: 2 })
      fireEvent.change(fromInput(), { target: { value: "1234.5678" } })
      expect(fromInput().value).toBe("1.234,56")

      fireEvent.click(applyButton())
      expect(onValueChange).toHaveBeenCalledWith({ min: "1234.56" })
    })

    it("keeps the caret stable when thousands grouping inserts a separator", () => {
      const { fromInput } = openFilter()
      const input = fromInput()
      fireEvent.change(input, { target: { value: "1000", selectionStart: 4 } })
      expect(input.value).toBe("1.000")
      expect(input.selectionStart).toBe(5)

      fireEvent.change(input, { target: { value: "12.000", selectionStart: 2 } })
      expect(input.value).toBe("12.000")
      expect(input.selectionStart).toBe(2)
    })
  })

  describe("accessibility and keyboard paths", () => {
    it("applies on Enter inside an input", () => {
      const { fromInput, onValueChange } = openFilter()
      fireEvent.change(fromInput(), { target: { value: "2500" } })
      fireEvent.submit(fromInput().closest("form") as HTMLFormElement)
      expect(onValueChange).toHaveBeenCalledWith({ min: "2500" })
    })

    it("exposes focusable presets, inputs, Clear and Apply in order", () => {
      const { fromInput, toInput, clearButton, applyButton } = openFilter({ presets: PRESETS })
      const presetButtons = PRESETS.map((p) => screen.getByRole("button", { name: p.label }))
      const ordered = [...presetButtons, fromInput(), toInput(), clearButton(), applyButton()]

      for (let i = 0; i < ordered.length - 1; i++) {
        const current = ordered[i] as HTMLElement
        const next = ordered[i + 1] as HTMLElement
        expect(
          current.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy()
        expect(current.tabIndex).toBeGreaterThanOrEqual(0)
      }
      expect((ordered[ordered.length - 1] as HTMLElement).tabIndex).toBeGreaterThanOrEqual(0)
    })

    it("disables the trigger when disabled is true", () => {
      const { trigger } = renderFilter({ disabled: true })
      expect(trigger()).toBeDisabled()
    })

    it("applies className and slot classNames", () => {
      const { trigger, fromInput } = openFilter({
        presets: PRESETS,
        className: "root-cls",
        classNames: {
          trigger: "trigger-cls",
          content: "content-cls",
          input: "input-cls",
          preset: "preset-cls",
        },
      })
      expect(trigger()).toHaveClass("root-cls", "trigger-cls")
      expect(fromInput()).toHaveClass("input-cls")
      expect(screen.getByRole("button", { name: "Under 1M" })).toHaveClass("preset-cls")
      expect(fromInput().closest('[data-slot="popover-content"]')).toHaveClass("content-cls")
    })
  })
})
