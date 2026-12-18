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
