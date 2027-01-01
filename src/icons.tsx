// Small inline icons. Arrow-like icons carry `icon-flip`, which CSS mirrors in right-to-left layouts.

const base = { className: 'icon', viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false } as const

export const MenuIcon = () => {
  return (
    <svg {...base}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

export const CloseIcon = () => {
  return (
    <svg {...base}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

/** Points toward the start of the line: left in LTR, right in RTL. */
export const BackIcon = () => {
  return (
    <svg {...base} className="icon icon-flip">
      <path d="M14.5 5.5L8 12l6.5 6.5" />
    </svg>
  )
}

/** Points toward the end of the line when collapsed; the parent button rotates it when expanded. */
export const ChevronIcon = () => {
  return (
    <svg {...base} className="icon icon-flip">
      <path d="M9.5 5.5L16 12l-6.5 6.5" />
    </svg>
  )
}

export const EditIcon = () => {
  return (
    <svg {...base}>
      <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />
    </svg>
  )
}

export const TrashIcon = () => {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
}

export const UpIcon = () => {
  return (
    <svg {...base}>
      <path d="M5.5 15L12 8.5l6.5 6.5" />
    </svg>
  )
}

export const DownIcon = () => {
  return (
    <svg {...base}>
      <path d="M5.5 9l6.5 6.5L18.5 9" />
    </svg>
  )
}

/** The place to hold when dragging a row. */
export const GripIcon = () => {
  return (
    <svg {...base}>
      <path d="M5 9h14M5 15h14" />
    </svg>
  )
}

export const ReorderIcon = () => {
  return (
    <svg {...base}>
      <path d="M8 19V5M4.5 8.5L8 5l3.5 3.5M16 5v14M12.5 15.5L16 19l3.5-3.5" />
    </svg>
  )
}

/** A circle arrow. Not mirrored in right-to-left layouts, like a clock. */
export const StartOverIcon = () => {
  return (
    <svg {...base}>
      <path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 4" />
    </svg>
  )
}

/** A drop of water: a general project. */
export const DropIcon = () => {
  return (
    <svg {...base}>
      <path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z" />
    </svg>
  )
}

export const CartIcon = () => {
  return (
    <svg {...base}>
      <path d="M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01" />
    </svg>
  )
}
