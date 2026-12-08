import type { PageProps } from '../../prototype/registry'

export default function PlaceholderPage({
  flowLabel,
  variationLabel,
  pageLabel,
}: PageProps) {
  return (
    <div className="flow-placeholder">
      <p className="flow-placeholder__label">
        {flowLabel} · {variationLabel} · {pageLabel}
      </p>
      <p className="flow-placeholder__hint">
        Placeholder — design coming in a later update.
      </p>
    </div>
  )
}
