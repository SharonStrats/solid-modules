import type { NamedNode } from 'rdflib'

export const questionnaireShape = {
  questionnaireClass: 'http://rdf-vocabulary.ddialliance.org/discovery#Questionnaire',
  title: 'https://schema.org/name',
  question: 'http://rdf-vocabulary.ddialliance.org/discovery#question',
  section: 'https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#section',
  sectionClass: 'https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#LearningSection',
  information: 'https://sharonstrats.github.io/solidnext-vocab/vocab/quiz#information',
  questionText: 'https://schema.org/text',
  questionType: 'https://schema.org/eduQuestionType'
} as const

export interface QuestionnaireQuestion {
  uri: NamedNode
  text: string
  type: string
}

export interface QuestionnaireSection {
  uri: NamedNode
  title?: string
  information?: string
  questions: QuestionnaireQuestion[]
}

export interface QuestionnaireDocument {
  uri: NamedNode
  title?: string
  sections: QuestionnaireSection[]
  questions: QuestionnaireQuestion[]
}
