import { LitElement, html, css } from 'lit';
import { sharedStyles } from './shared-styles.js';
import { formatCurrency, maskAccount } from '../utils/format.js';

/**
 * Tarjeta de cuenta. Al activarla emite `account-select` con el id de la cuenta.
 *
 * @fires account-select - detail: { accountId }
 */
export class BankAccountCard extends LitElement {
  static properties = {
    account: { type: Object },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
      }
      button {
        all: unset;
        box-sizing: border-box;
        display: grid;
        gap: 0.35rem;
        width: 100%;
        padding: 1.1rem 1.25rem;
        cursor: pointer;
        transition: transform 120ms ease, box-shadow 120ms ease;
      }
      button:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgb(0 0 0 / 0.08);
      }
      .name {
        font-weight: 600;
      }
      .balance {
        font-size: 1.5rem;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
    `,
  ];

  render() {
    const { account } = this;
    if (!account) return html``;
    return html`
      <button
        class="surface"
        part="card"
        aria-label="${account.name}, saldo ${formatCurrency(account.balance)}. Ver movimientos"
        @click=${this.#select}
      >
        <span class="name">${account.name}</span>
        <span class="muted">${account.type} · ${maskAccount(account.number)}</span>
        <span class="balance">${formatCurrency(account.balance)}</span>
      </button>
    `;
  }

  #select() {
    this.dispatchEvent(
      new CustomEvent('account-select', {
        detail: { accountId: this.account.id },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

customElements.define('bank-account-card', BankAccountCard);
