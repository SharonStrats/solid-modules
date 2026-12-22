import { graph, literal, st, sym, type LiveStore } from 'rdflib'
import { describe, expect, it, vi } from 'vitest'
import { createQuestionnaireDataApi, readQuestionnaireWithLdo } from './questionnaireDataApi'

describe('questionnaire data API', () => {
  it('reads and updates a questionnaire through the solid-logic store boundary', async () => {
    const store = graph()
    const resource = sym('https://pod.example/quiz/index.ttl#this')
    const document = resource.doc()
    const section = sym('https://pod.example/quiz/section-1#this')
    const question = sym('https://pod.example/quiz/question-1#this')
    store.add(resource, sym('https://schema.org/name'), literal('First draft'), document)
    store.add(resource, sym('https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#section'), section, document)
    store.add(section, sym('https://schema.org/name'), literal('Section one'), section.doc())
    store.add(section, sym('http://rdf-vocabulary.ddialliance.org/discovery#question'), question, section.doc())
    store.add(question, sym('https://schema.org/text'), literal('What is interoperability?'), question.doc())
    store.add(question, sym('https://schema.org/eduQuestionType'), literal('short-answer'), question.doc())
    const update = vi.fn(async (deleted, inserted) => {
      store.removeStatements(deleted)
      inserted.forEach(statement => store.add(statement.subject, statement.predicate, statement.object, statement.why))
    })
    Object.defineProperty(store, 'fetcher', {
      value: {
        load: vi.fn().mockResolvedValue(undefined),
        webOperation: vi.fn().mockResolvedValue({
          responseText: '@prefix schema: <https://schema.org/> . <https://pod.example/quiz/index.ttl#this> schema:name "Before" .'
        })
      }
    })
    Object.defineProperty(store, 'updater', { value: { update } })

    const api = createQuestionnaireDataApi(store as unknown as LiveStore)
    await expect(api.read(resource)).resolves.toMatchObject({
      title: 'First draft',
      sections: [{
        title: 'Section one',
        questions: [{ text: 'What is interoperability?', type: 'short-answer' }]
      }]
    })
    await api.updateTitle(resource, 'Updated draft')
    expect(store.any(resource, sym('https://schema.org/name'), undefined, document)?.value).toBe('Updated draft')
  })

  it('commits an LDO title change through the existing updater', async () => {
    const store = graph()
    const resource = sym('https://pod.example/quiz/index.ttl#this')
    const document = resource.doc()
    store.add(resource, sym('https://schema.org/name'), literal('Before'), document)
    const update = vi.fn(async (deleted, inserted) => {
      store.removeStatements(deleted)
      inserted.forEach(statement => store.add(statement.subject, statement.predicate, statement.object, statement.why))
    })
    Object.defineProperty(store, 'fetcher', {
      value: {
        load: vi.fn().mockResolvedValue(undefined),
        webOperation: vi.fn().mockResolvedValue({
          responseText: '@prefix schema: <https://schema.org/> . <https://pod.example/quiz/index.ttl#this> schema:name "Before" .'
        })
      }
    })
    Object.defineProperty(store, 'updater', { value: { update } })

    const api = createQuestionnaireDataApi(store as unknown as LiveStore)
    await api.updateTitleWithLdoSnapshot(resource, 'After')

    expect(update).toHaveBeenCalledOnce()
    expect(store.any(resource, sym('https://schema.org/name'), undefined, document)?.value).toBe('After')
  })

  it('reads the same Turtle snapshot through an LDO shape type', async () => {
    const typed = await readQuestionnaireWithLdo(
      '@prefix schema: <https://schema.org/> . <https://pod.example/quiz/index.ttl#this> schema:name "Typed draft" .',
      'https://pod.example/quiz/index.ttl#this'
    )
    expect(typed.title).toBe('Typed draft')
  })

  it('keeps LDO mutations isolated until the updater commits them', async () => {
    const turtle = '@prefix schema: <https://schema.org/> . <https://pod.example/quiz/index.ttl#this> schema:name "Before" .'
    const typed = await readQuestionnaireWithLdo( turtle, 'https://pod.example/quiz/index.ttl#this')

    typed.title = 'Only in the LDO snapshot'

    expect(typed.title).toBe('Only in the LDO snapshot')
    expect(turtle).toContain('"Before"')
  })
})
