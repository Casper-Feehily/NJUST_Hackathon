import { useEffect, useRef, type ReactNode } from 'react'

export function RoomDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog className="room-dialog" ref={ref} aria-labelledby="room-dialog-title" onCancel={e => { e.preventDefault(); onClose() }}>
    <header className="room-header"><h2 id="room-dialog-title">{title}</h2><button className="ghost-button" onClick={onClose} aria-label="关闭窗口">关闭</button></header>
    {children}
  </dialog>
}
