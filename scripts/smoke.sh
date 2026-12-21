#!/bin/sh
# Installs every built item into a fresh shadcn Vite app, the way a consumer would, then
# typechecks and builds that app with each item's demo. Needs network: init and add pull from
# npm and ui.shadcn.com.
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "${tmp:?}"' EXIT
app="$tmp/smoke-app"
shadcn="$root/node_modules/.bin/shadcn"

"$shadcn" init --template vite --base radix --preset nova --name smoke-app --cwd "$tmp" --no-monorepo --yes
"$shadcn" add "$root/public/r/status-split-pill.json" "$root/public/r/progress-circle.json" "$root/public/r/confirmation-dialog.json" "$root/public/r/copy-button.json" "$root/public/r/tag-input.json" "$root/public/r/money-range-filter.json" --cwd "$app" --yes

cp "$root/src/status-split-pill/status-split-pill-demo.tsx" "$app/src/components/status-split-pill-demo.tsx"
cp "$root/src/progress-circle/progress-circle-demo.tsx" "$app/src/components/progress-circle-demo.tsx"
cp "$root/src/confirmation-dialog/confirmation-dialog-demo.tsx" "$app/src/components/confirmation-dialog-demo.tsx"
cp "$root/src/copy-button/copy-button-demo.tsx" "$app/src/components/copy-button-demo.tsx"
cp "$root/src/tag-input/tag-input-demo.tsx" "$app/src/components/tag-input-demo.tsx"
cp "$root/src/money-range-filter/money-range-filter-demo.tsx" "$app/src/components/money-range-filter-demo.tsx"
cat > "$app/src/App.tsx" <<'TSX'
import { ConfirmationDialogDemo } from "@/components/confirmation-dialog-demo"
import { CopyButtonDemo } from "@/components/copy-button-demo"
import { MoneyRangeFilterDemo } from "@/components/money-range-filter-demo"
import { ProgressCircleDemo } from "@/components/progress-circle-demo"
import { StatusSplitPillDemo } from "@/components/status-split-pill-demo"
import { TagInputDemo } from "@/components/tag-input-demo"

export default function App() {
  return (
    <>
      <StatusSplitPillDemo />
      <ProgressCircleDemo />
      <ConfirmationDialogDemo />
      <CopyButtonDemo />
      <TagInputDemo />
      <MoneyRangeFilterDemo />
    </>
  )
}
TSX

cd "$app"
npx tsc -p tsconfig.app.json --noEmit
npm run build
echo "smoke: status-split-pill, progress-circle, confirmation-dialog, copy-button, tag-input and money-range-filter install, typecheck and build in a fresh shadcn app."
