import { commitTransaction, startTransaction, transactionChanges } from '@ldo/ldo'
import { Namespace, type LiveStore, literal, st, sym, blankNode, type NamedNode } from 'rdflib'
import type { Term } from '@rdfjs/types'
import {
  questionnaireShape,
  type QuestionnaireDocument,
  type QuestionnaireQuestion,
  type QuestionnaireSection
} from '../shapes/questionnaireShape'
import { readQuestionnaireWithLdo } from './ldoQuestionnaireAdapter'
export { readQuestionnaireWithLdo }

const rdf = Namespace('http://www.w3.org/1999/02/22-rdf-syntax-ns#')
const schema = Namespace('https://schema.org/')
const disco = Namespace('http://rdf-vocabulary.ddialliance.org/discovery#')
const quiz = Namespace('https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#')

type RdflibSubject = Parameters<typeof st>[0]
type RdflibPredicate = Parameters<typeof st>[1]
type RdflibObject = Parameters<typeof st>[2]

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

function questionFromStore (store: LiveStore, question: NamedNode): QuestionnaireQuestion {
  return {
    uri: question,
    text: store.any(question, schema('text'), undefined, question.doc())?.value ?? '',
    type: store.any(question, schema('eduQuestionType'), undefined, question.doc())?.value ?? ''
  }
}

export function createQuestionnaireDataApi (store: LiveStore) {
  async function read (resource: NamedNode): Promise<QuestionnaireDocument> {
    if (!store.fetcher) throw new Error('The Solid store has no fetcher.')
    await store.fetcher.load(resource.doc())

    const document = resource.doc()
    const sections = store.each(resource, quiz('section'), undefined, document)
      .filter((term): term is NamedNode => term.termType === 'NamedNode')
      .map((section): QuestionnaireSection => ({
        uri: section,
        title: store.any(section, schema('name'), undefined, section.doc())?.value,
        information: store.any(section, quiz('information'), undefined, section.doc())?.value,
        questions: store.each(section, disco('question'), undefined, section.doc())
          .filter((term): term is NamedNode => term.termType === 'NamedNode')
          .map(question => questionFromStore(store, question))
      }))

    const questions = store.each(resource, disco('question'), undefined, document)
      .filter((term): term is NamedNode => term.termType === 'NamedNode')
      .map(question => questionFromStore(store, question))

    return {
      uri: resource,
      title: store.any(resource, schema('name'), undefined, document)?.value,
      sections,
      questions
    }
  }

  async function updateTitle (resource: NamedNode, title: string): Promise<void> {
    if (!store.fetcher || !store.updater) throw new Error('The Solid store cannot update this resource.')
    const document = resource.doc()
    await store.fetcher.load(document)
    const existing = store.statementsMatching(resource, schema('name'), undefined, document)
    await store.updater.update(existing, [st(resource, schema('name'), literal(title), document)])
  }

  async function updateTitleWithLdoSnapshot (
    resource: NamedNode,
    turtle: string,
    title: string
  ): Promise<void> {
    if (!store.fetcher || !store.updater) throw new Error('The Solid store cannot update this resource.')
    await store.fetcher.load(resource.doc())

    const questionnaire = await readQuestionnaireWithLdo(turtle, resource.uri)
    startTransaction(questionnaire)
    questionnaire.title = title
    const changes = transactionChanges(questionnaire)
    commitTransaction(questionnaire)

    const document = resource.doc()
    const removed = Array.from(changes.removed ?? [], quad =>
      st(toRdflibSubject(quad.subject), toRdflibPredicate(quad.predicate), toRdflibObject(quad.object), document)
    )
    const added = Array.from(changes.added ?? [], quad =>
      st(toRdflibSubject(quad.subject), toRdflibPredicate(quad.predicate), toRdflibObject(quad.object), document)
    )
    await store.updater.update(removed, added)
  }

  return { read, updateTitle, updateTitleWithLdoSnapshot }
}

export type QuestionnaireDataApi = ReturnType<typeof createQuestionnaireDataApi>

export { questionnaireShape, rdf }
