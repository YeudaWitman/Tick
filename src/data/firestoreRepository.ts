import { collection, doc, onSnapshot, writeBatch, type DocumentData, type Firestore } from 'firebase/firestore'
import { isProjectColorId, isProjectIconId } from '../projectLook'
import { isDepartmentId, isProjectType } from '../shopping'
import { isValidDueDate, type Node } from '../tree'
import { chunk, type NodeRepository } from './repository'

// Firestore allows 500 operations per batch; stay well below it.
const BATCH_SIZE = 400

/** Converts a stored document into a node, tolerating missing fields. */
export function toNode(id: string, data: DocumentData): Node {
  const node: Node = {
    id,
    parentId: typeof data.parentId === 'string' ? data.parentId : null,
    title: typeof data.title === 'string' ? data.title : '',
    done: data.done === true,
    order: typeof data.order === 'number' ? data.order : 0,
  }
  if (typeof data.note === 'string' && data.note) node.note = data.note
  if (typeof data.createdAt === 'number') node.createdAt = data.createdAt
  if (typeof data.createdBy === 'string') node.createdBy = data.createdBy
  if (typeof data.createdByName === 'string') node.createdByName = data.createdByName
  const assignee = data.assignee
  if (typeof assignee?.name === 'string' && assignee.name) {
    node.assignee = typeof assignee.uid === 'string' ? { name: assignee.name, uid: assignee.uid } : { name: assignee.name }
  }
  if (typeof data.quantity === 'number' && data.quantity > 0) {
    node.quantity = data.quantity
    if (typeof data.unit === 'string' && data.unit) node.unit = data.unit
  }
  if (typeof data.dueDate === 'string' && isValidDueDate(data.dueDate)) node.dueDate = data.dueDate
  if (isProjectColorId(data.color)) node.color = data.color
  if (isProjectIconId(data.icon)) node.icon = data.icon
  if (isProjectType(data.type)) node.type = data.type
  if (isDepartmentId(data.department)) node.department = data.department
  return node
}

/** The document stored for a node. Optional fields are left out when empty. */
export function toDocument(node: Node): DocumentData {
  const { id, parentId, title, done, order, note, assignee, quantity, unit, dueDate, color, icon, type, department, createdAt, createdBy, createdByName } = node
  return {
    id,
    parentId,
    title,
    done,
    order,
    ...(note ? { note } : {}),
    ...(assignee ? { assignee } : {}),
    ...(quantity ? { quantity, ...(unit ? { unit } : {}) } : {}),
    ...(dueDate ? { dueDate } : {}),
    ...(color ? { color } : {}),
    ...(icon ? { icon } : {}),
    ...(type ? { type } : {}),
    ...(department ? { department } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
    ...(createdBy ? { createdBy } : {}),
    ...(createdByName ? { createdByName } : {}),
  }
}

/** Stores nodes in `spaces/{spaceId}/nodes`, shared by every member of the space. */
export function firestoreRepository(db: Firestore, spaceId: string): NodeRepository {
  const nodes = collection(db, 'spaces', spaceId, 'nodes')

  return {
    subscribe(onNodes, onError) {
      return onSnapshot(
        nodes,
        (snapshot) => onNodes(snapshot.docs.map((d) => toNode(d.id, d.data()))),
        (error) => onError(error),
      )
    },

    async save({ upserts, deletes }) {
      const ops = [
        ...upserts.map((n) => ({ kind: 'set' as const, node: n })),
        ...deletes.map((id) => ({ kind: 'delete' as const, id })),
      ]
      for (const group of chunk(ops, BATCH_SIZE)) {
        const batch = writeBatch(db)
        for (const op of group) {
          if (op.kind === 'set') {
            // set() replaces the whole document, so leaving a field out removes a cleared value.
            batch.set(doc(nodes, op.node.id), toDocument(op.node))
          } else {
            batch.delete(doc(nodes, op.id))
          }
        }
        await batch.commit()
      }
    },
  }
}

/** Writes many nodes into a space (used for the demo content and for importing local data). */
export async function writeNodes(db: Firestore, spaceId: string, nodes: Node[]): Promise<void> {
  await firestoreRepository(db, spaceId).save({ upserts: nodes, deletes: [] })
}
