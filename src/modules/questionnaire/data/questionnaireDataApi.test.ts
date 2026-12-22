import { graph, literal, st, sym, type LiveStore } from 'rdflib'
import { describe, expect, it, vi } from 'vitest'
import { createQuestionnaireDataApi, readQuestionnaireWithLdo } from './questionnaireDataApi'

describe('questionnaire data API', () => {
  it('reads and updates a questionnaire through the solid-logic store boundary', async () => {
    const store = graph()
    const resource = sym('https://pod.example/quiz/index.ttl#this')
    const document = resource.doc()
    store.add(resource, sym('https://schema.org/name'), literal('First draft'), document)
    const update = vi.fn(async (deleted, inserted) => {
      store.removeStatements(deleted)
      inserted.forEach(statement => store.add(statement.subject, statement.predicate, statement.object, statement.why))
    })
    Object.defineProperty(store, 'fetcher', { value: { load: vi.fn().mockResolvedValue(undefined) } })
    Object.defineProperty(store, 'updater', { value: { update } })

    const api = createQuestionnaireDataApi(store as unknown as LiveStore)
    await expect(api.read(resource)).resolves.toMatchObject({ title: 'First draft' })
    await api.updateTitle(resource, 'Updated draft')
    expect(store.any(resource, sym('https://schema.org/name'), undefined, document)?.value).toBe('Updated draft')
  })

  it('reads the same Turtle snapshot through an LDO shape type', async () => {
    const typed = await readQuestionnaireWithLdo(
      '@prefix schema: <https://schema.org/> . <https://pod.example/quiz/index.ttl#this> schema:name "Typed draft" .',
      'https://pod.example/quiz/index.ttl#this'
    )
    expect(typed.title).toBe('Typed draft')
  })
})
