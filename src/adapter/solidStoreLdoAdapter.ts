import {
  commitTransaction,
  createLdoDataset,
  parseRdf,
  startTransaction,
  transactionChanges,
  type LdoBase,
  type ShapeType
} from '@ldo/ldo'
import type { Term } from '@rdfjs/types'
import { blankNode, literal, type LiveStore, st, sym } from 'rdflib'

type RdflibSubject = Parameters<typeof st>[0]
type RdflibPredicate = Parameters<typeof st>[1]
type RdflibObject = Parameters<typeof st>[2]

export interface LdoResourceSnapshot<Type extends LdoBase> {
  turtle: string
  dataset: ReturnType<typeof createLdoDataset>
  object: Type
}

function toRdflibTerm (term: Term): RdflibSubject | RdflibPredicate | RdflibObject {
  if (term.termType === 'NamedNode') return sym(term.value)
  if (term.termType === 'BlankNode') return blankNode(term.value)
  if (term.termType === 'Literal') {
    return literal(term.value, term.language || sym(term.datatype.value))
  }
  throw new Error(`Unsupported LDO RDF term: ${term.termType}`)
}

function toRdflibSubject (term: Term): RdflibSubject {
  const converted = toRdflibTerm(term)
  if (converted.termType === 'NamedNode' || converted.termType === 'BlankNode') {
    return converted as RdflibSubject
  }
  throw new Error(`Unsupported LDO RDF subject: ${term.termType}`)
}

function toRdflibPredicate (term: Term): RdflibPredicate {
  const converted = toRdflibTerm(term)
  if (converted.termType === 'NamedNode') {
    return converted as RdflibPredicate
  }
  throw new Error(`Unsupported LDO RDF predicate: ${term.termType}`)
}

function toRdflibObject (term: Term): RdflibObject {
  return toRdflibTerm(term) as RdflibObject
}

export function createSolidStoreLdoAdapter (store: LiveStore) {
  async function read<Type extends LdoBase> (
    resourceUri: string,
    shapeType: ShapeType<Type>
  ): Promise<LdoResourceSnapshot<Type>> {
    if (!store.fetcher) throw new Error('The Solid store has no fetcher.')
    const response = await store.fetcher.webOperation('GET', resourceUri)
    if (!response.responseText) throw new Error(`The resource did not return Turtle: ${resourceUri}`)
    const parsed = await parseRdf(response.responseText, { format: 'text/turtle', baseIRI: resourceUri })
    const dataset = createLdoDataset(parsed)
    const object = dataset.usingType(shapeType).fromSubject(resourceUri)
    return { turtle: response.responseText, dataset, object }
  }

  async function commit<Type extends LdoBase> (
    resourceUri: string,
    object: Type,
    mutate: (object: Type) => void | Promise<void>
  ): Promise<void> {
    if (!store.updater) throw new Error('The Solid store cannot update this resource.')
    startTransaction(object)
    await mutate(object)
    const changes = transactionChanges(object)
    commitTransaction(object)
    const document = sym(resourceUri).doc()
    const removed = Array.from(changes.removed ?? [], quad =>
      st(toRdflibSubject(quad.subject), toRdflibPredicate(quad.predicate), toRdflibObject(quad.object), document)
    )
    const added = Array.from(changes.added ?? [], quad =>
      st(toRdflibSubject(quad.subject), toRdflibPredicate(quad.predicate), toRdflibObject(quad.object), document)
    )
    await store.updater.update(removed, added)
  }

  return { read, commit }
}

export type SolidStoreLdoAdapter = ReturnType<typeof createSolidStoreLdoAdapter>
