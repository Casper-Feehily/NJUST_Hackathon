import { useEffect, useRef } from 'react'
import { LEARNING_GUIDES, type LearningGuide } from '../data/learningGuides'

export function LearningPrompt({ guide, onClose, onComparison }: {
  guide: LearningGuide
  onClose: () => void
  onComparison: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { title, description } = LEARNING_GUIDES[guide]

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-backdrop principle-backdrop learning-backdrop"
      data-guide={guide}
      aria-labelledby="learning-title"
      aria-describedby="learning-description"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <div className="modal-card learning-card">
        <div className="learning-heading">
          <h2 id="learning-title">{title}</h2>
          <button type="button" className="modal-close" onClick={close} aria-label="关闭教学提示">×</button>
        </div>
        <p id="learning-description">{description}</p>
        <div className="learning-actions">
          {guide === 'deadlock' ? (
            <>
              <button type="button" className="ghost-button" onClick={close}>继续观察</button>
              <button type="button" className="primary-button" onClick={() => {
                dialogRef.current?.close()
                onComparison()
              }}>
                查看对称性对比 <span aria-hidden="true">→</span>
              </button>
            </>
          ) : (
            <button type="button" className="primary-button" onClick={close}>继续实验</button>
          )}
        </div>
      </div>
    </dialog>
  )
}
