import { createLdoDataset, parseRdf } from '@ldo/ldo'
import type { QuestionnaireLdo } from '../shapes/questionnaireLdo'
import { questionnaireShapeType } from '../shapes/questionnaireLdo'

/**
 * Reads a snapshot with LDO without taking ownership of the Solid connection.
 *
 * The caller supplies Turtle loaded by solid-logic. Persisting changes remains
 * the responsibility of QuestionnaireDataApi, so rdflib and LDO cannot
 * silently maintain competing remote versions.
 */
export async function readQuestionnaireWithLdo (turtle: string, subjectUri: string): Promise<QuestionnaireLdo> {
  const parsed = await parseRdf(turtle, { format: 'text/turtle', baseIRI: subjectUri })
  const dataset = createLdoDataset(parsed)
  return dataset.usingType(questionnaireShapeType).fromSubject(subjectUri)
}
