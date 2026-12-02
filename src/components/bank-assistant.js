import { LitElement, html, css, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { sharedStyles } from './shared-styles.js';
import { interpret, intentToDeepLink } from '../services/assistant.js';
import { formatCurrency } from '../utils/format.js';

const SUGGESTIONS = [
  'Transfiere 500 de nómina a ahorro',
  '¿Cuál es mi saldo de ahorro?',
  'Ver movimientos de nómina',
];

let messageId = 0;

/**
 * Asistente virtual. Interpreta la petición y responde con un deep link que
 * abre la vista correspondiente con los datos ya precargados.
 *
 * @fires assistant-navigate - detail: { link }
 */
export class BankAssistant extends LitElement {
  static properties = {
    accounts: { type: Array },
    initialQuery: { type: String, attribute: 'initial-query' },
    _messages: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      .chat {
        display: grid;
        gap: 0.75rem;
        padding: 1.25rem;
        min-height: 16rem;
        align-content: start;
      }
      .msg {
        max-width: 85%;
        padding: 0.65rem 0.9rem;
        border-radius: 14px;
        line-height: 1.4;
      }
      .user {
        justify-self: end;
        background: var(--bk-primary, #0b5cad);
        color: var(--bk-primary-text, #fff);
      }
      .bot {
        justify-self: start;
        background: var(--bk-bg, #f4f6fa);
      }
      .bot a {
        display: inline-block;
        margin-top: 0.4rem;
        color: var(--bk-primary, #0b5cad);
        font-weight: 600;
      }
      form {
        display: flex;
        gap: 0.5rem;
        padding: 0 1.25rem 1.25rem;
      }
      input {
        flex: 1;
        min-width: 0;
        font: inherit;
        padding: 0.6rem 0.9rem;
        border-radius: 999px;
        border: 1px solid var(--bk-border, #dde3ec);
        background: var(--bk-bg, #f4f6fa);
        color: inherit;
      }
      .suggestions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0 1.25rem 1rem;
      }
      .suggestions button {
        font: inherit;
        font-size: 0.85rem;
        padding: 0.35rem 0.75rem;
        border-radius: 999px;
        border: 1px solid var(--bk-border, #dde3ec);
        background: transparent;
        color: inherit;
        cursor: pointer;
      }
    `,
  ];

  constructor() {
    super();
    this.accounts = [];
    this.initialQuery = '';
    this._messages = [
      { id: messageId++, from: 'bot', text: 'Hola, ¿qué quieres hacer? Puedo preparar transferencias, consultar saldos y abrir tus movimientos.' },
    ];
  }

  #initialQueryAnswered = false;

  updated() {
    // Un deep link como #/asistente?q=... llega con la pregunta ya escrita;
    // se responde cuando ya hay cuentas para poder reconocerlas.
    if (this.initialQuery && this.accounts.length && !this.#initialQueryAnswered) {
      this.#initialQueryAnswered = true;
      this.ask(this.initialQuery);
    }
  }

  ask(text) {
    const question = text.trim();
    if (!question) return;
    this._messages = [...this._messages, { id: messageId++, from: 'user', text: question }, this.#reply(question)];
  }

  render() {
    return html`
      <section class="surface" aria-label="Asistente virtual">
        <div class="chat" role="log" aria-live="polite">
          ${repeat(
            this._messages,
            (msg) => msg.id,
            (msg) => html`
              <div class="msg ${msg.from}">
                ${msg.text}
                ${msg.link
                  ? html`<br /><a href=${msg.link} @click=${(e) => this.#navigate(e, msg.link)}>${msg.linkLabel}</a>`
                  : nothing}
              </div>
            `,
          )}
        </div>
        <div class="suggestions">
          ${SUGGESTIONS.map((s) => html`<button type="button" @click=${() => this.ask(s)}>${s}</button>`)}
        </div>
        <form @submit=${this.#submit}>
          <label class="sr-only" for="pregunta">Escribe tu petición</label>
          <input id="pregunta" name="pregunta" autocomplete="off" placeholder="Ej. manda 1,200 a viaje" />
          <button class="primary" type="submit">Enviar</button>
        </form>
      </section>
    `;
  }

  #reply(question) {
    const intent = interpret(question, this.accounts);
    const reply = { id: messageId++, from: 'bot' };
    const account = this.accounts.find((a) => a.id === intent.accountId);

    switch (intent.type) {
      case 'transfer': {
        const { origen, destino, monto } = intent.params;
        const name = (id) => this.accounts.find((a) => a.id === id)?.name;
        const parts = [
          monto && formatCurrency(monto),
          origen && `desde ${name(origen)}`,
          destino && `hacia ${name(destino)}`,
        ].filter(Boolean);
        reply.text = parts.length
          ? `Preparé la transferencia ${parts.join(' ')}. Revisa y confirma los datos.`
          : 'Te abro el formulario de transferencia para que completes los datos.';
        reply.link = intentToDeepLink(intent);
        reply.linkLabel = 'Abrir transferencia precargada →';
        break;
      }
      case 'balance':
        reply.text = account
          ? `El saldo de ${account.name} es ${formatCurrency(account.balance)}.`
          : this.accounts.map((a) => `${a.name}: ${formatCurrency(a.balance)}`).join(' · ');
        break;
      case 'movements':
        if (account) {
          reply.text = `Estos son los movimientos de ${account.name}.`;
          reply.link = intentToDeepLink(intent);
          reply.linkLabel = 'Ver movimientos →';
        } else {
          reply.text = '¿De qué cuenta? Por ejemplo: “movimientos de ahorro”.';
        }
        break;
      default:
        reply.text = 'No entendí la petición. Prueba con una transferencia, un saldo o tus movimientos.';
    }
    return reply;
  }

  #submit(event) {
    event.preventDefault();
    const input = event.target.elements.pregunta;
    this.ask(input.value);
    input.value = '';
  }

  #navigate(event, link) {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent('assistant-navigate', { detail: { link }, bubbles: true, composed: true }));
  }
}

customElements.define('bank-assistant', BankAssistant);
