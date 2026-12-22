import { html } from 'lit'
import { property, state } from 'lit/decorators.js'
import { customElement, WebComponent } from 'solid-ui'
import type { QuestionnaireDocument } from '../shapes/questionnaireShape'
import styles from './QuestionnaireEntry.styles.css'

@customElement('solid-questionnaire-entry')
export default class QuestionnaireEntry extends WebComponent {
  static styles = styles

  @property({ attribute: false })
  accessor questionnaire: QuestionnaireDocument | null = null

  @property({ attribute: false })
  accessor onSave: ((title: string) => Promise<void>) | null = null

  @state()
  private accessor draftTitle = ''

  willUpdate (changedProperties: Map<PropertyKey, unknown>) {
    if (changedProperties.has('questionnaire')) {
      this.draftTitle = this.questionnaire?.title ?? ''
    }
  }

  private async save (event: Event) {
    event.preventDefault()
    if (this.onSave) {
      await this.onSave(this.draftTitle)
    } else if (this.questionnaire) {
      this.questionnaire.title = this.draftTitle
    }
  }

  render () {
    if (!this.questionnaire) {
      return html`<p role="status">No questionnaire loaded.</p>`
    }

    return html`
      <form @submit=${this.save}>
        <label>
          Questionnaire title
          <input .value=${this.draftTitle} @input=${(event: Event) => {
            this.draftTitle = (event.target as HTMLInputElement).value
          }}>
        </label>
        <button type="submit">Save questionnaire</button>
      </form>
    `
  }
}
