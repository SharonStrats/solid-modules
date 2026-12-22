import { html } from 'lit'
import { property } from 'lit/decorators.js'
import { customElement, WebComponent } from 'solid-ui'
import type { QuestionnaireDocument } from '../shapes/questionnaireShape'
import styles from './QuestionnaireEntry.styles.css'

@customElement('solid-questionnaire-entry')
export default class QuestionnaireEntry extends WebComponent {
  static styles = styles

  @property({ attribute: false })
  accessor questionnaire: QuestionnaireDocument | null = null

  render () {
    if (!this.questionnaire) {
      return html`<p role="status">No questionnaire loaded.</p>`
    }

    return html`
      <form @submit=${(event: Event) => event.preventDefault()}>
        <label>
          Questionnaire title
          <input .value=${this.questionnaire.title ?? ''} @input=${(event: Event) => {
            if (this.questionnaire) this.questionnaire.title = (event.target as HTMLInputElement).value
          }}>
        </label>
        <p>Question entry will be moved here after the data boundary is validated.</p>
      </form>
    `
  }
}
