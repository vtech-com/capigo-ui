import { Moon, Sun } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ConfirmationDialogDemo } from "@/confirmation-dialog/confirmation-dialog-demo"
import { CopyButtonDemo } from "@/copy-button/copy-button-demo"
import { cn } from "@/lib/utils"
import { MoneyRangeFilterDemo } from "@/money-range-filter/money-range-filter-demo"
import { ProgressCircleDemo } from "@/progress-circle/progress-circle-demo"
import { StatusSplitPillDemo } from "@/status-split-pill/status-split-pill-demo"
import { TagInputDemo } from "@/tag-input/tag-input-demo"

type PreviewItem = {
  id: string
  name: string
  description: string
  render: () => React.ReactNode
}

const ITEMS: PreviewItem[] = [
  {
    id: "money-range-filter",
    name: "money-range-filter",
    description:
      "Toolbar filter for picking an exact decimal-string money range inside a popover, with optional presets and live thousands grouping.",
    render: () => <MoneyRangeFilterDemo />,
  },
  {
    id: "status-split-pill",
    name: "status-split-pill",
    description:
      "Lifecycle status control: current status dot and label, menu of allowed transitions, and a chevron for the happy path.",
    render: () => <StatusSplitPillDemo />,
  },
  {
    id: "progress-circle",
    name: "progress-circle",
    description:
      "Small progressbar ring showing a percentage for cards or dense table cells.",
    render: () => <ProgressCircleDemo />,
  },
  {
    id: "confirmation-dialog",
    name: "confirmation-dialog",
    description:
      "Simple or type-to-confirm AlertDialog keeping footer buttons on one row at every width.",
    render: () => <ConfirmationDialogDemo />,
  },
  {
    id: "copy-button",
    name: "copy-button",
    description:
      "Copy button with burst feedback and accessible status announcement, plus CopyableCode.",
    render: () => <CopyButtonDemo />,
  },
  {
    id: "tag-input",
    name: "tag-input",
    description:
      "TagChip, TagList with overflow badge, and TagInput combobox for adding and removing tags.",
    render: () => <TagInputDemo />,
  },
]

export function PreviewApp() {
  const [selected, setSelected] = React.useState<string>("all")
  const [dark, setDark] = React.useState(false)

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])

  const visibleItems =
    selected === "all" ? ITEMS : ITEMS.filter((item) => item.id === selected)

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
            <div className="flex items-baseline gap-2.5">
              <span className="text-sm font-semibold tracking-tight">capigo-ui</span>
              <span className="text-xs text-muted-foreground">
                {ITEMS.length} registry components
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDark((prev) => !prev)}
            >
              {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
              <span>{dark ? "Light" : "Dark"}</span>
            </Button>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 py-8 md:grid-cols-[220px_1fr]">
          <nav aria-label="Components" className="flex flex-col gap-1 md:sticky md:top-16 md:self-start">
            <button
              type="button"
              onClick={() => setSelected("all")}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                selected === "all"
                  ? "bg-secondary font-medium text-secondary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              All components
            </button>
            {ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item.id)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-left font-mono text-xs transition-colors",
                  selected === item.id
                    ? "bg-secondary font-medium text-secondary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.name}
              </button>
            ))}
          </nav>

          <main className="flex flex-col gap-6">
            {visibleItems.map((item) => (
              <section
                key={item.id}
                className="flex flex-col gap-4 rounded-xl border bg-card p-6 text-card-foreground shadow-xs"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="font-mono text-sm font-semibold">{item.name}</h2>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                <div className="rounded-lg border bg-background p-6">{item.render()}</div>
              </section>
            ))}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
