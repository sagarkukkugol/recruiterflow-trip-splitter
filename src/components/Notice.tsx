interface NoticeProps {
  message: string
  onDismiss: () => void
}

/** A dismissible success message, announced to screen readers. */
export function Notice({ message, onDismiss }: NoticeProps) {
  return (
    <div className="notice" role="status">
      <span>{message}</span>
      <button type="button" className="button button--ghost button--small" onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  )
}
