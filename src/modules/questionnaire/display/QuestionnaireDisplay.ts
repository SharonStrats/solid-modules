import { html } from 'lit'
import { property } from 'lit/decorators.js'
import { customElement, WebComponent } from 'solid-ui'
import type { QuestionnaireDocument } from '../shapes/questionnaireShape'
import styles from './QuestionnaireDisplay.styles.css'

@customElement('solid-questionnaire-display')
export default class QuestionnaireDisplay extends WebComponent {
  static styles = styles

  @property({ attribute: false })
  accessor questionnaire: QuestionnaireDocument | null = null

  render () {
    if (!this.questionnaire) {
      return html`<p role="status">No questionnaire loaded.</p>`
    }

    return html`
      <article aria-labelledby="questionnaire-display-title">
        <h1 id="questionnaire-display-title">${this.questionnaire.title ?? 'Untitled questionnaire'}</h1>
        ${this.questionnaire.sections.map(section => html`
          <section aria-labelledby=${`section-${section.uri.value}`}>
            <h2 id=${`section-${section.uri.value}`}>${section.title ?? 'Section'}</h2>
            ${section.information ? html`<p>${section.information}</p>` : ''}
            <ol>
              ${section.questions.map(question => html`<li>${question.text || 'Untitled question'}</li>`)}
            </ol>
          </section>
        `)}
        ${this.questionnaire.sections.length === 0
          ? html`<ol>${this.questionnaire.questions.map(question => html`<li>${question.text || 'Untitled question'}</li>`)}</ol>`
          : ''}
      </article>
    `
  }
}
