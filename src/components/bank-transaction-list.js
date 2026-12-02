import { LitElement, html, css, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { sharedStyles } from './shared-styles.js';
import { formatCurrency, formatDate } from '../utils/format.js';

/**
 * Lista de movimientos con estados de carga, vacío y error.
 *
 * @fires retry - el usuario pide reintentar tras un error
 */
export class BankTransactionList extends LitElement {
  static properties = {
    transactions: { type: Array },
    loading: { type: Boolean },
    error: { type: String },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.85rem 1.1rem;
        border-top: 1px solid var(--bk-border, #dde3ec);
      }
      li:first-child {
        border-top: 0;
      }
      .amount {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .positive {
        color: var(--bk-positive, #11845b);
      }
      .negative {
        color: var(--bk-negative, #c0392b);
      }
      .state {
        padding: 1.25rem;
        text-align: center;
      }
    `,
  ];

  constructor() {
    super();
    this.transactions = [];
    this.loading = false;
    this.error = '';
  }

  render() {
    if (this.loading) {
      return html`<div class="surface state muted" role="status">Cargando movimientos…</div>`;
    }
    if (this.error) {
      return html`
        <div class="surface state" role="alert">
          <p>${this.error}</p>
          <button class="primary" @click=${this.#retry}>Reintentar</button>
        </div>
      `;
    }
    if (!this.transactions.length) {
      return html`<div class="surface state muted">Sin movimientos en este periodo.</div>`;
    }
    return html`
      <ul class="surface" aria-label="Movimientos">
        ${repeat(
          this.transactions,
          (item) => item.id,
          (item) => html`
            <li>
              <div>
                <div>${item.description}</div>
                <small class="muted">${formatDate(item.date)}</small>
              </div>
              <span class="amount ${item.amount >= 0 ? 'positive' : 'negative'}">
                ${item.amount >= 0 ? '+' : nothing}${formatCurrency(item.amount)}
              </span>
            </li>
          `,
        )}
      </ul>
    `;
  }

  #retry() {
    this.dispatchEvent(new CustomEvent('retry', { bubbles: true, composed: true }));
  }
}

customElements.define('bank-transaction-list', BankTransactionList);
