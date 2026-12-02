import { LitElement, html, css, nothing } from 'lit';
import { sharedStyles } from './shared-styles.js';
import { validateTransfer, MAX_CONCEPT_LENGTH } from '../utils/validation.js';
import { formatCurrency } from '../utils/format.js';

const EMPTY_FORM = Object.freeze({ origen: '', destino: '', monto: '', concepto: '' });

/**
 * Formulario de transferencia entre cuentas propias. `prefill` permite abrirlo
 * con datos de un deep link o del asistente; el formulario valida antes de emitir.
 *
 * @fires transfer-submit - detail: { origen, destino, monto, concepto }
 */
export class BankTransferForm extends LitElement {
  static properties = {
    accounts: { type: Array },
    prefill: { type: Object },
    submitting: { type: Boolean },
    serverError: { type: String, attribute: 'server-error' },
    _form: { state: true },
    _errors: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      form {
        display: grid;
        gap: 1rem;
        padding: 1.25rem;
      }
      label {
        display: grid;
        gap: 0.35rem;
        font-weight: 600;
      }
      input,
      select {
        font: inherit;
        padding: 0.6rem 0.75rem;
        border-radius: 8px;
        border: 1px solid var(--bk-border, #dde3ec);
        background: var(--bk-bg, #f4f6fa);
        color: inherit;
      }
      [aria-invalid='true'] {
        border-color: var(--bk-negative, #c0392b);
      }
      .error {
        color: var(--bk-negative, #c0392b);
        font-weight: 400;
        font-size: 0.9rem;
      }
      .alert {
        margin: 0;
        padding: 0.75rem 1rem;
        border-radius: 8px;
        background: color-mix(in srgb, var(--bk-negative, #c0392b) 12%, transparent);
      }
    `,
  ];

  constructor() {
    super();
    this.accounts = [];
    this.prefill = {};
    this.submitting = false;
    this.serverError = '';
    this._form = { ...EMPTY_FORM };
    this._errors = {};
  }

  willUpdate(changed) {
    if (changed.has('prefill')) {
      const { origen = '', destino = '', monto = '', concepto = '' } = this.prefill ?? {};
      this._form = { origen, destino, monto: String(monto), concepto };
      this._errors = {};
    }
  }

  updated() {
    // El valor del <select> se asigna después de renderizar las opciones;
    // si se enlaza antes, el navegador no encuentra la opción y lo ignora.
    for (const name of ['origen', 'destino']) {
      const select = this.renderRoot.querySelector(`#${name}`);
      if (select && select.value !== this._form[name]) select.value = this._form[name];
    }
  }

  /** Limpia el formulario tras una transferencia exitosa. */
  reset() {
    this._form = { ...EMPTY_FORM };
    this._errors = {};
  }

  render() {
    const { _form: form, _errors: errors } = this;
    return html`
      <form class="surface" novalidate @submit=${this.#submit} @input=${this.#input} @change=${this.#input}>
        ${this.serverError ? html`<p class="alert" role="alert">${this.serverError}</p>` : nothing}
        ${this.#accountSelect('origen', 'Cuenta de origen', form.origen, errors.origen)}
        ${this.#accountSelect('destino', 'Cuenta de destino', form.destino, errors.destino)}
        ${this.#field('monto', 'Monto (MXN)', html`
          <input
            id="monto"
            name="monto"
            inputmode="decimal"
            autocomplete="off"
            .value=${form.monto}
            aria-invalid=${errors.monto ? 'true' : 'false'}
            aria-describedby="monto-error"
          />`, errors.monto)}
        ${this.#field('concepto', 'Concepto (opcional)', html`
          <input
            id="concepto"
            name="concepto"
            maxlength=${MAX_CONCEPT_LENGTH}
            .value=${form.concepto}
            aria-invalid=${errors.concepto ? 'true' : 'false'}
            aria-describedby="concepto-error"
          />`, errors.concepto)}
        <button class="primary" type="submit" ?disabled=${this.submitting}>
          ${this.submitting ? 'Enviando…' : 'Transferir'}
        </button>
      </form>
    `;
  }

  #accountSelect(name, label, value, error) {
    return this.#field(name, label, html`
      <select
        id=${name}
        name=${name}
        aria-invalid=${error ? 'true' : 'false'}
        aria-describedby="${name}-error"
      >
        <option value="">Selecciona una cuenta</option>
        ${this.accounts.map(
          (account) => html`
            <option value=${account.id}>
              ${account.name} · ${formatCurrency(account.balance)}
            </option>
          `,
        )}
      </select>`, error);
  }

  #field(name, label, control, error) {
    return html`
      <label for=${name}>
        ${label} ${control}
        <span class="error" id="${name}-error">${error ?? nothing}</span>
      </label>
    `;
  }

  #input(event) {
    const { name, value } = event.target;
    if (!(name in this._form)) return;
    this._form = { ...this._form, [name]: value };
    if (this._errors[name]) this._errors = { ...this._errors, [name]: undefined };
  }

  #submit(event) {
    event.preventDefault();
    const errors = validateTransfer(this._form, this.accounts);
    this._errors = errors;
    if (Object.keys(errors).length) {
      const firstInvalid = this.renderRoot.querySelector(`#${Object.keys(errors)[0]}`);
      firstInvalid?.focus();
      return;
    }
    this.dispatchEvent(
      new CustomEvent('transfer-submit', {
        detail: { ...this._form, monto: Number(this._form.monto), concepto: this._form.concepto.trim() },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

customElements.define('bank-transfer-form', BankTransferForm);
