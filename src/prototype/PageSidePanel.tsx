import type { PageConfig } from './navConfig'

type PageSidePanelProps = {
  open: boolean
  pages: readonly PageConfig[]
  activePageId: string
  onClose: () => void
  onPageChange: (pageId: string) => void
}

export default function PageSidePanel({
  open,
  pages,
  activePageId,
  onClose,
  onPageChange,
}: PageSidePanelProps) {
  return (
    <>
      <div
        className={`page-panel-backdrop${open ? ' is-open' : ''}`}
        onClick={onClose}
        aria-hidden={!open}
      />
      <aside
        className={`page-panel${open ? ' is-open' : ''}`}
        aria-label="Page navigation"
        aria-hidden={!open}
      >
        <div className="page-panel__header">
          <div className="page-panel__heading">
            <span className="page-panel__eyebrow">Pages</span>
          </div>
          <button
            type="button"
            className="page-panel__close"
            aria-label="Close page navigation"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <nav className="page-panel__nav" aria-label="Pages">
          {pages.map((page) => {
            const isActive = page.id === activePageId
            return (
              <button
                key={page.id}
                type="button"
                className={`page-panel__item${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onPageChange(page.id)}
              >
                {page.label}
              </button>
            )
          })}
        </nav>
      </aside>
    </>
  )
}
