import { resolvePage } from './registry'

type FlowStageProps = {
  flowId: string
  variationId: string
  pageId: string
  onNavigate: (pageId: string) => void
}

export default function FlowStage({
  flowId,
  variationId,
  pageId,
  onNavigate,
}: FlowStageProps) {
  const resolved = resolvePage(flowId, variationId, pageId)

  if (!resolved) {
    return (
      <div className="flow-stage flow-stage--empty">
        <p>
          No page registered for {flowId} / {variationId} / {pageId}.
        </p>
      </div>
    )
  }

  const { Component, meta } = resolved

  return (
    <main
      className="flow-stage"
      aria-label={`${flowId} ${variationId} ${pageId}`}
    >
      <Component {...meta} onNavigate={onNavigate} />
    </main>
  )
}
