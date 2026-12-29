import { createPortal } from 'react-dom'
import { useModal } from '../lib/useModal.js'

export default function Modal({ onClose, label, wide = false, children }) {
  const { dialogProps } = useModal(true, onClose, label)

  return createPortal(
    <div className="dlg-backdrop" onClick={onClose}>
      <div className={`dlg${wide ? ' dlg-wide' : ''}`} {...dialogProps} onClick={(e) => e.stopPropagation()}>
        <button className="dlg-close" onClick={onClose} aria-label="Close">
          <i className="fa-solid fa-xmark"></i>
        </button>
        {children}
      </div>
    </div>,
    document.body
  )
}
