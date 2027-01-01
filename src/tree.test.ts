import { describe, expect, it } from 'vitest'
import { MAX_DEPTH, NOTE_MAX_LENGTH, addNode, canAddChild, checkState, childrenOf, deleteNode, depthOf, descendantIds, progressOf, renameNode, setNote, toggle, type Node, setAssignee, ASSIGNEE_NAME_MAX_LENGTH, QUANTITY_MAX, QUANTITY_UNIT_MAX_LENGTH, setQuantity, formatQuantity, unitsInUse, setDueDate, isValidDueDate, daysBetween, isOverdue, toDateKey, dueUrgency, dueLabel, sortByDueDate, assignedTo, finishesProject, assigneesOf, nextOrder, overallProgress, setLook, moveNode, canReorder, moveInto, parentOptions, canChangeParent, doneLeafIds, untickAll, tickAgain, stepAmount } from './tree'

// trip (project)
//  ├─ bag A
//  │   ├─ a1
//  │   └─ a2
//  └─ bag B
//      ├─ b1
//      ├─ b2
//      └─ b3
function sample(): Node[] {
  let n: Node[] = []
  n = addNode(n, null, 'trip', 'trip')
  n = addNode(n, 'trip', 'bag A', 'A')
  n = addNode(n, 'trip', 'bag B', 'B')
  n = addNode(n, 'A', 'a1', 'a1')
  n = addNode(n, 'A', 'a2', 'a2')
  n = addNode(n, 'B', 'b1', 'b1')
  n = addNode(n, 'B', 'b2', 'b2')
  n = addNode(n, 'B', 'b3', 'b3')
  return n
}

describe('moving a task', () => {
  const titles = (n: Node[], parent: string) => childrenOf(n, parent).map((c) => c.id)
  const changed = (a: Node[], b: Node[]) => b.filter((n) => !a.includes(n)).map((n) => n.id)

  it('moves up, down, to the start and to the end, changing only the moved task', () => {
    const n = sample()
    const cases: [string, number, string[]][] = [
      ['b3', 0, ['b3', 'b1', 'b2']],
      ['b3', 1, ['b1', 'b3', 'b2']],
      ['b1', 1, ['b2', 'b1', 'b3']],
      ['b1', 2, ['b2', 'b3', 'b1']],
    ]
    for (const [id, index, expected] of cases) {
      const moved = moveNode(n, id, index)
      expect(titles(moved, 'B')).toEqual(expected)
      expect(changed(n, moved)).toEqual([id])
    }
  })

  it('takes the subtasks along and keeps everything else', () => {
    const n = toggle(sample(), 'b2')
    const moved = moveNode(n, 'B', 0)
    expect(titles(moved, 'trip')).toEqual(['B', 'A'])
    expect(titles(moved, 'B')).toEqual(['b1', 'b2', 'b3'])
    expect(progressOf(moved, 'trip')).toEqual(progressOf(n, 'trip'))
  })

  it('changes nothing for the same place or an unknown task, and limits the place to the list', () => {
    const n = sample()
    expect(moveNode(n, 'b2', 1)).toBe(n)
    expect(moveNode(n, 'nope', 0)).toBe(n)
    expect(titles(moveNode(n, 'b1', 99), 'B')).toEqual(['b2', 'b3', 'b1'])
    expect(titles(moveNode(n, 'b3', -5), 'B')).toEqual(['b3', 'b1', 'b2'])
  })

  it('renumbers the siblings when two of them have the same order', () => {
    // Two people adding at the same moment both get the next number.
    const n = sample().map((c) => (c.id === 'b3' ? { ...c, order: 1 } : c))
    expect(titles(n, 'B')).toEqual(['b1', 'b2', 'b3'])
    expect(titles(moveNode(n, 'b1', 1), 'B')).toEqual(['b2', 'b1', 'b3'])
    expect(titles(moveNode(n, 'b3', 1), 'B')).toEqual(['b1', 'b3', 'b2'])
  })

  it('keeps working after very many moves into the same gap', () => {
    let n = sample()
    for (let i = 0; i < 200; i++) {
      const last = titles(n, 'B')[2]
      n = moveNode(n, last, 1)
      expect(titles(n, 'B')[1]).toBe(last)
    }
  })

  it('still adds new tasks at the end', () => {
    const n = addNode(moveNode(sample(), 'b1', 2), 'B', 'b4', 'b4')
    expect(titles(n, 'B')).toEqual(['b2', 'b3', 'b1', 'b4'])
  })

  it('is possible only when some task has a sibling', () => {
    let n = addNode([], null, 'p', 'p')
    expect(canReorder(n, 'p')).toBe(false)
    n = addNode(n, 'p', 'only', 'only')
    expect(canReorder(n, 'p')).toBe(false)
    n = addNode(addNode(n, 'only', 'x', 'x'), 'only', 'y', 'y')
    expect(canReorder(n, 'p')).toBe(true)
  })
})

describe('moving a task into another one', () => {
  const ids = (n: Node[], parent: string) => childrenOf(n, parent).map((c) => c.id)
  const places = (n: Node[], id: string) => parentOptions(n, id).map((o) => `${o.node.id}${o.current ? '*' : ''}`)

  it('offers the project and its other tasks, in list order, and marks where the task is now', () => {
    expect(places(sample(), 'a1')).toEqual(['trip', 'A*', 'a2', 'B', 'b1', 'b2', 'b3'])
    expect(parentOptions(sample(), 'a1').map((o) => o.depth)).toEqual([0, 1, 2, 1, 2, 2, 2])
  })

  it('leaves out the task itself, what is under it, other projects and places that are too deep', () => {
    let n = addNode(sample(), null, 'other', 'other')
    // A has one level under it, so it fits under B but not under b1.
    expect(places(n, 'A')).toEqual(['trip*', 'B'])
    n = addNode(n, 'a1', 'x', 'x')
    expect(places(n, 'A')).toEqual(['trip*'])
    expect(canChangeParent(n, 'A')).toBe(false)
    expect(canChangeParent(n, 'x')).toBe(true)
    expect(places(n, 'trip')).toEqual([])
  })

  it('puts the task last, with everything under it', () => {
    const n = moveInto(sample(), 'A', 'B')
    expect(ids(n, 'trip')).toEqual(['B'])
    expect(ids(n, 'B')).toEqual(['b1', 'b2', 'b3', 'A'])
    expect(ids(n, 'A')).toEqual(['a1', 'a2'])
    expect(ids(moveInto(n, 'a1', 'trip'), 'trip')).toEqual(['B', 'a1'])
  })

  it('reopens a finished task that gets an unfinished one, and drops its quantity', () => {
    const n = moveInto(setQuantity(toggle(sample(), 'b1'), 'b1', 2, 'kg'), 'a1', 'b1')
    expect(checkState(n, 'b1')).toBe('none')
    expect(n.find((c) => c.id === 'b1')).not.toHaveProperty('quantity')
    expect(n.find((c) => c.id === 'b1')).not.toHaveProperty('unit')
  })

  it('keeps a finished task finished', () => {
    const n = moveInto(toggle(sample(), 'a1'), 'a1', 'b1')
    expect(checkState(n, 'a1')).toBe('all')
    expect(checkState(n, 'b1')).toBe('all')
  })

  it('turns a parent that lost its last child into a task that is not done', () => {
    let n = toggle(sample(), 'A')
    n = moveInto(moveInto(n, 'a1', 'B'), 'a2', 'B')
    expect(checkState(n, 'A')).toBe('none')
    expect(checkState(n, 'a2')).toBe('all')
  })

  it('changes nothing for a place that is not allowed', () => {
    const n = addNode(sample(), null, 'other', 'other')
    for (const [id, to] of [['A', 'A'], ['A', 'a1'], ['A', 'trip'], ['A', 'b1'], ['A', 'other'], ['A', 'nope'], ['nope', 'A'], ['trip', 'other']]) {
      expect(moveInto(n, id, to)).toBe(n)
    }
  })
})

describe('structure', () => {
  it('computes depth and enforces the max depth', () => {
    let n = sample()
    expect(depthOf(n, 'trip')).toBe(0)
    expect(depthOf(n, 'a1')).toBe(2)
    n = addNode(n, 'a1', 'deep', 'deep')
    expect(depthOf(n, 'deep')).toBe(MAX_DEPTH)
    expect(canAddChild(n, 'deep')).toBe(false)
    const after = addNode(n, 'deep', 'too deep', 'x')
    expect(after).toBe(n)
  })

  it('ignores blank titles and trims', () => {
    const n = sample()
    expect(addNode(n, 'A', '   ')).toBe(n)
    expect(renameNode(n, 'A', '  hello ').find((x) => x.id === 'A')!.title).toBe('hello')
    expect(renameNode(n, 'A', ' ')).toBe(n)
  })

  it('keeps sibling order stable', () => {
    const n = sample()
    expect(childrenOf(n, 'B').map((x) => x.id)).toEqual(['b1', 'b2', 'b3'])
  })
})

describe('progress', () => {
  it('counts leaves, not averages of averages', () => {
    let n = sample()
    n = toggle(n, 'a1')
    n = toggle(n, 'a2') // bag A fully done: 2 of 5 leaves overall
    expect(progressOf(n, 'A')).toEqual({ done: 2, total: 2, pct: 100 })
    expect(progressOf(n, 'B')).toEqual({ done: 0, total: 3, pct: 0 })
    expect(progressOf(n, 'trip')).toEqual({ done: 2, total: 5, pct: 40 })
  })

  it('empty project has zero progress and a leaf reports itself', () => {
    const n = addNode([], null, 'empty', 'p')
    expect(progressOf(n, 'p')).toEqual({ done: 0, total: 1, pct: 0 })
    expect(descendantIds(n, 'p')).toEqual([])
  })
})

describe('toggle', () => {
  it('leaf toggles itself', () => {
    let n = sample()
    n = toggle(n, 'b1')
    expect(checkState(n, 'b1')).toBe('all')
    expect(checkState(n, 'B')).toBe('partial')
    n = toggle(n, 'b1')
    expect(checkState(n, 'b1')).toBe('none')
    expect(checkState(n, 'B')).toBe('none')
  })

  it('checking a parent marks every descendant done', () => {
    let n = sample()
    n = toggle(n, 'B')
    expect(['b1', 'b2', 'b3'].every((id) => checkState(n, id) === 'all')).toBe(true)
    expect(checkState(n, 'B')).toBe('all')
    expect(checkState(n, 'trip')).toBe('partial')
  })

  it('partial parent completes everything; full parent resets everything', () => {
    let n = sample()
    n = toggle(n, 'b2') // partial
    n = toggle(n, 'B')
    expect(progressOf(n, 'B').pct).toBe(100)
    n = toggle(n, 'B')
    expect(progressOf(n, 'B').pct).toBe(0)
  })

  it('toggling the project affects the whole tree', () => {
    let n = sample()
    n = toggle(n, 'trip')
    expect(progressOf(n, 'trip').pct).toBe(100)
    n = toggle(n, 'trip')
    expect(progressOf(n, 'trip').pct).toBe(0)
  })
})

describe('starting a project over', () => {
  const ticked = () => toggle(toggle(sample(), 'A'), 'b1')

  it('unticks everything in the project and changes nothing else', () => {
    const before = setDueDate(setNote(ticked(), 'a1', 'blue one'), 'b1', '2030-01-02')
    const after = untickAll(before, 'trip')
    expect(after).toEqual(before.map((n) => ({ ...n, done: false })))
    expect(after.find((n) => n.id === 'b2')).toBe(before.find((n) => n.id === 'b2'))
  })

  it('leaves other projects alone', () => {
    let n = addNode(ticked(), null, 'other', 'other')
    n = toggle(addNode(n, 'other', 'o1', 'o1'), 'o1')
    expect(checkState(untickAll(n, 'trip'), 'other')).toBe('all')
  })

  it('changes nothing when nothing is ticked', () => {
    const n = sample()
    expect(untickAll(n, 'trip')).toBe(n)
    expect(doneLeafIds(n, 'trip')).toEqual([])
  })

  it('can be undone, keeping what was ticked since', () => {
    const ids = doneLeafIds(ticked(), 'trip')
    expect(ids).toEqual(['a1', 'a2', 'b1'])
    const n = tickAgain(toggle(untickAll(ticked(), 'trip'), 'b3'), ids)
    expect(doneLeafIds(n, 'trip')).toEqual(['a1', 'a2', 'b1', 'b3'])
    expect(checkState(n, 'A')).toBe('all')
  })

  it('undo skips tasks that were deleted or got subtasks since', () => {
    let n = untickAll(ticked(), 'trip')
    n = addNode(deleteNode(n, 'a1'), 'b1', 'new', 'new')
    n = tickAgain(n, ['a1', 'a2', 'b1'])
    expect(doneLeafIds(n, 'trip')).toEqual(['a2'])
    expect(n.find((c) => c.id === 'b1')?.done).toBe(false)
  })
})

describe('reopen on add', () => {
  it('a finished task reopens when a subtask is added', () => {
    let n = sample()
    n = toggle(n, 'A')
    expect(checkState(n, 'A')).toBe('all')
    n = addNode(n, 'A', 'a3', 'a3')
    expect(checkState(n, 'A')).toBe('partial')
  })

  it('a finished leaf becomes not-done when it gains its first child', () => {
    let n = sample()
    n = toggle(n, 'a1')
    n = addNode(n, 'a1', 'sub', 'sub')
    expect(checkState(n, 'a1')).toBe('none')
  })
})

describe('delete', () => {
  it('removes the whole subtree', () => {
    const n = deleteNode(sample(), 'B')
    expect(n.map((x) => x.id).sort()).toEqual(['A', 'a1', 'a2', 'trip'])
  })

  it('removes a project with everything under it', () => {
    expect(deleteNode(sample(), 'trip')).toEqual([])
  })

  it('parent that loses its last child becomes a not-done leaf', () => {
    let n = sample()
    n = toggle(n, 'A')
    n = deleteNode(n, 'a1')
    n = deleteNode(n, 'a2')
    expect(checkState(n, 'A')).toBe('none')
  })

  it('unknown id is a no-op', () => {
    const n = sample()
    expect(deleteNode(n, 'nope')).toBe(n)
  })
})

describe('setNote', () => {
  it('sets a trimmed note and leaves other nodes alone', () => {
    const n = setNote(sample(), 'A', '  bring the charger \n')
    expect(n.find((x) => x.id === 'A')!.note).toBe('bring the charger')
    expect(n.find((x) => x.id === 'B')!.note).toBeUndefined()
  })

  it('blank text removes the note and leaves no empty field behind', () => {
    const withNote = setNote(sample(), 'A', 'x')
    const cleared = setNote(withNote, 'A', '   ')
    expect('note' in cleared.find((x) => x.id === 'A')!).toBe(false)
  })

  it('cuts very long text', () => {
    const n = setNote(sample(), 'A', 'y'.repeat(NOTE_MAX_LENGTH + 50))
    expect(n.find((x) => x.id === 'A')!.note).toHaveLength(NOTE_MAX_LENGTH)
  })

  it('does not change done state or progress', () => {
    const before = sample()
    const after = setNote(before, 'a1', 'note')
    expect(progressOf(after, 'trip')).toEqual(progressOf(before, 'trip'))
  })
})

describe('creation info', () => {
  it('stores who created a node and when', () => {
    const [node] = addNode([], null, 'trip', 'p', { createdAt: 1000, createdBy: 'u1', createdByName: 'Dad' })
    expect(node).toMatchObject({ createdAt: 1000, createdBy: 'u1', createdByName: 'Dad' })
  })

  it('survives edits, checking and assigning', () => {
    let nodes = addNode([], null, 'trip', 'p', { createdAt: 1000, createdBy: 'u1' })
    nodes = renameNode(nodes, 'p', 'holiday')
    nodes = setNote(nodes, 'p', 'soon')
    nodes = toggle(nodes, 'p')
    nodes = setAssignee(nodes, 'p', { name: 'Mom' })
    expect(nodes[0]).toMatchObject({ createdAt: 1000, createdBy: 'u1' })
  })
})

describe('setAssignee', () => {
  const nodes = addNode([], null, 'bag', 'a')

  it('assigns a member or a person without an account', () => {
    expect(setAssignee(nodes, 'a', { name: 'Mom', uid: 'u2' })[0].assignee).toEqual({ name: 'Mom', uid: 'u2' })
    expect(setAssignee(nodes, 'a', { name: '  Noa ' })[0].assignee).toEqual({ name: 'Noa' })
  })

  it('removes the field on null or a blank name', () => {
    const assigned = setAssignee(nodes, 'a', { name: 'Noa' })
    expect('assignee' in setAssignee(assigned, 'a', null)[0]).toBe(false)
    expect('assignee' in setAssignee(assigned, 'a', { name: '   ' })[0]).toBe(false)
  })

  it('cuts very long names', () => {
    expect(setAssignee(nodes, 'a', { name: 'x'.repeat(100) })[0].assignee?.name).toHaveLength(ASSIGNEE_NAME_MAX_LENGTH)
  })
})

describe('quantity', () => {
  const nodes = addNode(addNode([], null, 'list', 'p'), 'p', 'milk', 'm')

  it('sets an amount with an optional unit', () => {
    const withUnit = setQuantity(nodes, 'm', 2, ' liters ').find((n) => n.id === 'm')!
    expect(withUnit.quantity).toBe(2)
    expect(withUnit.unit).toBe('liters')
    const plain = setQuantity(nodes, 'm', 3).find((n) => n.id === 'm')!
    expect(plain.quantity).toBe(3)
    expect('unit' in plain).toBe(false)
  })

  it('rounds to two decimals and caps very large amounts', () => {
    expect(setQuantity(nodes, 'm', 1.2345).find((n) => n.id === 'm')!.quantity).toBe(1.23)
    expect(setQuantity(nodes, 'm', 5_000_000).find((n) => n.id === 'm')!.quantity).toBe(QUANTITY_MAX)
  })

  it('clears both fields for null, zero, negative or invalid amounts', () => {
    const set = setQuantity(nodes, 'm', 2, 'kg')
    for (const bad of [null, 0, -1, NaN, Infinity, 0.004]) {
      const cleared = setQuantity(set, 'm', bad, 'kg').find((n) => n.id === 'm')!
      expect('quantity' in cleared).toBe(false)
      expect('unit' in cleared).toBe(false)
    }
  })

  it('cuts a long unit and drops a blank one', () => {
    expect(setQuantity(nodes, 'm', 1, 'x'.repeat(50)).find((n) => n.id === 'm')!.unit).toHaveLength(QUANTITY_UNIT_MAX_LENGTH)
    expect('unit' in setQuantity(nodes, 'm', 1, '   ').find((n) => n.id === 'm')!).toBe(false)
  })

  it('does not touch other nodes or progress', () => {
    const after = setQuantity(nodes, 'm', 4, 'kg')
    expect(after.find((n) => n.id === 'p')).toEqual(nodes.find((n) => n.id === 'p'))
    expect(progressOf(after, 'p')).toEqual(progressOf(nodes, 'p'))
  })

  it('formats with and without a unit', () => {
    expect(formatQuantity(2)).toBe('2')
    expect(formatQuantity(0.5, 'l')).toBe('0.5 l')
  })

  it('is ignored for a node that has subtasks', () => {
    const withKid = addNode(nodes, 'm', 'organic', 'o')
    expect(setQuantity(withKid, 'm', 2, 'l')).toBe(withKid)
  })

  it('is dropped from a task when it gets its first subtask', () => {
    const withQty = setQuantity(nodes, 'm', 2, 'l')
    const parent = addNode(withQty, 'm', 'organic', 'o').find((n) => n.id === 'm')!
    expect('quantity' in parent).toBe(false)
    expect('unit' in parent).toBe(false)
    expect(setQuantity(nodes, 'm', 2, 'l').find((n) => n.id === 'm')!.quantity).toBe(2)
  })

  it('lists units by how often they are used', () => {
    let n = addNode(nodes, 'p', 'rice', 'r')
    n = addNode(n, 'p', 'beans', 'b')
    n = setQuantity(setQuantity(setQuantity(n, 'm', 1, 'l'), 'r', 2, 'kg'), 'b', 1, 'kg')
    expect(unitsInUse(n)).toEqual(['kg', 'l'])
    expect(unitsInUse(nodes)).toEqual([])
  })
})

describe('due date', () => {
  const nodes = addNode(addNode(addNode([], null, 'trip', 'p'), 'p', 'bag', 'b'), 'b', 'socks', 's')

  it('sets and clears a date on any node, projects and parents included', () => {
    for (const id of ['p', 'b', 's']) {
      const set = setDueDate(nodes, id, '2026-12-25')
      expect(set.find((n) => n.id === id)!.dueDate).toBe('2026-12-25')
      const cleared = setDueDate(set, id, null).find((n) => n.id === id)!
      expect('dueDate' in cleared).toBe(false)
    }
  })

  it('keeps a parent\'s date when it gains a subtask', () => {
    const withDate = setDueDate(addNode([], null, 'p', 'p'), 'p', '2026-12-25')
    expect(addNode(withDate, 'p', 'a', 'a').find((n) => n.id === 'p')!.dueDate).toBe('2026-12-25')
  })

  it('treats an invalid date as clearing it', () => {
    const set = setDueDate(nodes, 's', '2026-12-25')
    for (const bad of ['', 'tomorrow', '2026-2-3', '2026-02-30', '2026-13-01', '25/12/2026']) {
      expect('dueDate' in setDueDate(set, 's', bad).find((n) => n.id === 's')!).toBe(false)
    }
  })

  it('validates calendar days', () => {
    expect(isValidDueDate('2026-12-25')).toBe(true)
    expect(isValidDueDate('2028-02-29')).toBe(true)
    expect(isValidDueDate('2026-02-29')).toBe(false)
    expect(isValidDueDate('0000-01-01')).toBe(false)
  })

  it('counts days between two dates, across month and year ends', () => {
    expect(daysBetween('2026-12-20', '2026-12-20')).toBe(0)
    expect(daysBetween('2026-12-20', '2026-12-21')).toBe(1)
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2026-12-20', '2026-12-19')).toBe(-1)
    expect(daysBetween('2026-03-01', '2026-02-01')).toBe(-28)
  })

  it('formats a device day as YYYY-MM-DD', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toDateKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })

  it('is overdue only when the date has passed and the task is not done', () => {
    const dated = setDueDate(nodes, 's', '2026-12-19')
    expect(isOverdue(dated, 's', '2026-12-20')).toBe(true)
    expect(isOverdue(dated, 's', '2026-12-19')).toBe(false)
    expect(isOverdue(dated, 's', '2026-12-18')).toBe(false)
    expect(isOverdue(toggle(dated, 's'), 's', '2026-12-20')).toBe(false)
    expect(isOverdue(nodes, 's', '2026-12-20')).toBe(false)
  })

  it('judges a parent by its progress', () => {
    const dated = setDueDate(nodes, 'b', '2026-12-19')
    expect(isOverdue(dated, 'b', '2026-12-20')).toBe(true)
    expect(isOverdue(toggle(dated, 'b'), 'b', '2026-12-20')).toBe(false)
  })
})

describe('project due date display', () => {
  const today = '2026-12-20'
  const project = addNode(addNode([], null, 'trip', 'p'), 'p', 'bag', 'b')
  const urgency = (date: string, nodes = project) => dueUrgency(setDueDate(nodes, 'p', date), 'p', today)

  it('turns soon within 7 days and overdue after the day', () => {
    expect(urgency('2026-12-28')).toBe('normal')
    expect(urgency('2026-12-27')).toBe('soon')
    expect(urgency('2026-12-20')).toBe('soon')
    expect(urgency('2026-12-19')).toBe('overdue')
    expect(dueUrgency(project, 'p', today)).toBe('normal')
  })

  it('is never urgent when finished', () => {
    const done = toggle(project, 'p')
    expect(urgency('2026-12-19', done)).toBe('normal')
    expect(urgency('2026-12-21', done)).toBe('normal')
  })

  it('counts days up to 30 either way, then shows the date', () => {
    expect(dueLabel('2026-12-20', today, false)).toEqual({ kind: 'today' })
    expect(dueLabel('2026-12-21', today, false)).toEqual({ kind: 'tomorrow' })
    expect(dueLabel('2026-12-23', today, false)).toEqual({ kind: 'in', count: 3 })
    expect(dueLabel('2027-01-19', today, false)).toEqual({ kind: 'in', count: 30 })
    expect(dueLabel('2027-01-20', today, false)).toEqual({ kind: 'date' })
    expect(dueLabel('2026-12-18', today, false)).toEqual({ kind: 'overdue', count: 2 })
    expect(dueLabel('2026-11-19', today, false)).toEqual({ kind: 'date' })
  })

  it('does not call a finished project overdue', () => {
    expect(dueLabel('2026-12-18', today, true)).toEqual({ kind: 'date' })
  })

  it('lists dated projects first, earliest on top, and keeps the order of the rest', () => {
    let nodes: Node[] = []
    for (const id of ['a', 'b', 'c', 'd', 'e']) nodes = addNode(nodes, null, id, id)
    nodes = setDueDate(nodes, 'b', '2027-01-01')
    nodes = setDueDate(nodes, 'd', '2026-12-01')
    nodes = setDueDate(nodes, 'e', '2027-01-01')
    expect(sortByDueDate(childrenOf(nodes, null)).map((n) => n.id)).toEqual(['d', 'b', 'e', 'a', 'c'])
  })
})

describe('finishesProject', () => {
  it('is true only for the tap that completes the last task', () => {
    let n = toggle(sample(), 'A')
    expect(finishesProject(n, 'b1')).toBe(false)
    expect(finishesProject(n, 'B')).toBe(true)
    n = toggle(toggle(n, 'b1'), 'b2')
    expect(finishesProject(n, 'b3')).toBe(true)
  })

  it('is false when a finished project is reopened, and for an unknown node', () => {
    const n = toggle(sample(), 'trip')
    expect(finishesProject(n, 'b1')).toBe(false)
    expect(finishesProject(n, 'missing')).toBe(false)
  })
})

describe('tasks assigned to a member', () => {
  const me = { name: 'Me', uid: 'me' }
  const other = { name: 'Other', uid: 'other' }
  const titles = (nodes: Node[]) => assignedTo(nodes, 'me').flatMap((g) => g.tasks.map((t) => t.node.title))

  it('lists only my leaves, with the tasks above them', () => {
    const nodes = setAssignee(sample(), 'A', me)
    const [group] = assignedTo(nodes, 'me')
    expect(group.project.id).toBe('trip')
    expect(group.tasks.map((t) => t.node.title)).toEqual(['a1', 'a2'])
    expect(group.tasks[0].path).toEqual(['bag A'])
  })

  it('lets the closest assignee win', () => {
    const b = childrenOf(sample(), 'B')
    let nodes = setAssignee(sample(), 'A', me)
    nodes = setAssignee(nodes, childrenOf(nodes, 'A')[0].id, other)
    nodes = setAssignee(nodes, 'B', other)
    nodes = setAssignee(nodes, b[1].id, me)
    expect(titles(nodes)).toEqual(['a2', 'b2'])
  })

  it('leaves out a task given to someone without an account', () => {
    let nodes = setAssignee(sample(), 'A', me)
    nodes = setAssignee(nodes, childrenOf(nodes, 'A')[0].id, { name: 'Kid' })
    expect(titles(nodes)).toEqual(['a2'])
  })

  it('counts progress over my tasks only', () => {
    let nodes = setAssignee(sample(), 'A', me)
    nodes = toggle(nodes, childrenOf(nodes, 'A')[0].id)
    expect(assignedTo(nodes, 'me')[0]).toMatchObject({ done: 1, total: 2, pct: 50 })
  })

  it('takes the closest due date from the task or the ones above it', () => {
    let nodes = setAssignee(sample(), 'A', me)
    nodes = setDueDate(nodes, 'A', '2027-01-05')
    nodes = setDueDate(nodes, childrenOf(nodes, 'A')[1].id, '2027-01-02')
    expect(assignedTo(nodes, 'me')[0].tasks.map((t) => t.dueDate)).toEqual(['2027-01-05', '2027-01-02'])
  })

  it('has no groups when nothing is assigned to me', () => {
    expect(assignedTo(sample(), 'me')).toEqual([])
  })
})

describe('project look', () => {
  it('sets, replaces and clears the color and icon of a project', () => {
    let n = setLook(sample(), 'trip', { color: 'pink', icon: 'beach' })
    expect(n.find((x) => x.id === 'trip')).toMatchObject({ color: 'pink', icon: 'beach' })
    n = setLook(n, 'trip', { color: 'cyan' })
    expect(n.find((x) => x.id === 'trip')).toMatchObject({ color: 'cyan' })
    expect(n.find((x) => x.id === 'trip')).not.toHaveProperty('icon')
    expect(setLook(n, 'trip', {})).toEqual(sample())
  })

  it('leaves tasks alone', () => {
    expect(setLook(sample(), 'A', { color: 'pink' })).toEqual(sample())
  })
})

describe('nextOrder', () => {
  it('comes after the last sibling, also when one in the middle is gone', () => {
    expect(nextOrder([], null)).toBe(0)
    expect(nextOrder(deleteNode(sample(), 'A'), 'trip')).toBe(2)
  })
})

describe('overallProgress', () => {
  it('counts every leaf of every project once, and skips projects with no tasks', () => {
    let n = toggle(sample(), 'A')
    n = addNode(n, null, 'empty', 'empty')
    n = addNode(n, null, 'other', 'other')
    n = addNode(n, 'other', 'o1', 'o1')
    expect(overallProgress(n)).toEqual({ done: 2, total: 6, pct: 33 })
  })

  it('is zero without projects', () => {
    expect(overallProgress([])).toEqual({ done: 0, total: 0, pct: 0 })
  })
})

describe('assigneesOf', () => {
  it('lists everyone once, where the closest assignee wins', () => {
    let n = setAssignee(sample(), 'A', { name: 'Dad', uid: 'u1' })
    n = setAssignee(n, 'a2', { name: 'Noa' })
    n = setAssignee(n, 'b1', { name: 'Daddy', uid: 'u1' })
    expect(assigneesOf(n, 'trip')).toEqual([{ name: 'Dad', uid: 'u1' }, { name: 'Noa' }])
  })

  it('leaves out someone whose tasks all belong to others', () => {
    let n = setAssignee(sample(), 'A', { name: 'Dad' })
    n = setAssignee(n, 'a1', { name: 'Noa' })
    n = setAssignee(n, 'a2', { name: 'Noa' })
    expect(assigneesOf(n, 'trip')).toEqual([{ name: 'Noa' }])
    expect(assigneesOf(sample(), 'trip')).toEqual([])
  })
})

describe('stepAmount', () => {
  it('goes up and down by one, and starts from an empty field', () => {
    expect(stepAmount('', 1)).toBe('1')
    expect(stepAmount('1,5', 1)).toBe('2.5')
    expect(stepAmount('3', -1)).toBe('2')
  })

  it('is empty when nothing is left, and stops at the largest amount', () => {
    expect(['1', '0.5', '', 'x'].map((a) => stepAmount(a, -1))).toEqual(['', '', '', ''])
    expect(stepAmount(String(QUANTITY_MAX), 1)).toBe(String(QUANTITY_MAX))
  })
})
