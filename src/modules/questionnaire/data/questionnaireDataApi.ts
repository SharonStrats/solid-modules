import { Namespace, type LiveStore, literal, st, type NamedNode } from 'rdflib'
import {
  questionnaireShape,
  type QuestionnaireDocument,
  type QuestionnaireQuestion,
  type QuestionnaireSection
} from '../shapes/questionnaireShape'
import { readQuestionnaireWithLdo } from './ldoQuestionnaireAdapter'
import { createSolidStoreLdoAdapter } from '../../../adapter/solidStoreLdoAdapter'
import { questionnaireShapeType } from '../shapes/questionnaireLdo'
export { readQuestionnaireWithLdo }

const rdf = Namespace('http://www.w3.org/1999/02/22-rdf-syntax-ns#')
const schema = Namespace('https://schema.org/')
const disco = Namespace('http://rdf-vocabulary.ddialliance.org/discovery#')
const quiz = Namespace('https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#')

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
    title: string
  ): Promise<void> {
    const adapter = createSolidStoreLdoAdapter(store)
    const snapshot = await adapter.read(resource.uri, questionnaireShapeType)
    await adapter.commit(resource.uri, snapshot.object, object => {
      object.title = title
    })
  }

  return { read, updateTitle, updateTitleWithLdoSnapshot }
}

export type QuestionnaireDataApi = ReturnType<typeof createQuestionnaireDataApi>

export { questionnaireShape, rdf }
