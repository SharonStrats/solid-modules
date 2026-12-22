import type { ShapeType } from '@ldo/ldo'
import type { LdoBase } from '@ldo/ldo'

export interface QuestionnaireLdo extends LdoBase {
  '@id': string
  title?: string
}

export const questionnaireShapeType: ShapeType<QuestionnaireLdo> = {
  schema: {
    type: 'Schema',
    shapes: [{
      type: 'ShapeDecl',
      id: 'https://sharonstrats.github.io/solid-modules/shapes#QuestionnaireShape',
      shapeExpr: {
        type: 'Shape',
        expression: {
          type: 'EachOf',
          expressions: []
        }
      }
    }]
  },
  shape: 'https://sharonstrats.github.io/solid-modules/shapes#QuestionnaireShape',
  context: {
    title: 'https://schema.org/name'
  }
}
