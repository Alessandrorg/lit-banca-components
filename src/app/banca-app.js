import { LitElement, html, css, nothing } from 'lit';
import { sharedStyles } from '../components/shared-styles.js';
import '../components/bank-account-card.js';
import '../components/bank-transaction-list.js';
import '../components/bank-transfer-form.js';
import '../components/bank-assistant.js';
import { parseDeepLink, buildDeepLink } from '../router/deep-link.js';
import { createBankingApi, withRetry, ApiError } from '../services/banking-api.js';
import { formatCurrency } from '../utils/format.js';

const NAV = [
  { route: 'cuentas', label: 'Cuentas' },
  { route: 'transferir', label: 'Transferir' },
  { route: 'asistente', label: 'Asistente' },
];

const FRIENDLY_ERRORS = {
  INSUFFICIENT_FUNDS: 'No tienes saldo suficiente en la cuenta de origen.',
  SAME_ACCOUNT: 'La cuenta de destino debe ser distinta a la de origen.',
  NOT_FOUND: 'Una de las cuentas ya no está disponible.',
};

const messageFor = (error) =>
  error instanceof ApiError ? FRIENDLY_ERRORS[error.code] ?? error.message : 'Ocurrió un error inesperado. Intenta más tarde.';

/** Contenedor de la app: navega por deep links y conecta los componentes con la API. */
export class BancaApp extends LitElement {
  static properties = {
    _route: { state: true },
    _params: { state: true },
    _accounts: { state: true },
    _accountsError: { state: true },
    _transactions: { state: true },
    _transactionsLoading: { state: true },
    _transactionsError: { state: true },
    _submitting: { state: true },
    _transferError: { state: true },
    _receipt: { state: true },
  };

  static styles = [
    sharedStyles,
    css`
      :host {
        display: block;
        max-width: 960px;
        margin: 0 auto;
        padding: 1.5rem 1rem 3rem;
      }
      header {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        margin-bottom: 1.5rem;
      }
      h1 {
        margin: 0;
        font-size: 1.4rem;
      }
      h2 {
        font-size: 1.1rem;
        margin: 0 0 1rem;
      }
      nav {
        display: flex;
        gap: 0.25rem;
      }
      nav a {
        padding: 0.45rem 0.9rem;
        border-radius: 999px;
        color: inherit;
        text-decoration: none;
        font-weight: 600;
      }
      nav a[aria-current='page'] {
        background: var(--bk-primary, #0b5cad);
        color: var(--bk-primary-text, #fff);
      }
      .grid {
        display: grid;
        gap: 1rem;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      }
      .receipt {
        margin-bottom: 1rem;
        padding: 1rem 1.25rem;
      }
      .back {
        display: inline-block;
        margin-bottom: 1rem;
        color: var(--bk-primary, #0b5cad);
      }
    `,
  ];

  #api = createBankingApi({ latency: 350, failureRate: 0.15 });
  #transactionsRequest;
  #onHashChange = () => this.#syncRoute();

  constructor() {
    super();
    this._accounts = [];
    this._transactions = [];
    this._receipt = null;
  }

  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('hashchange', this.#onHashChange);
    this.#syncRoute();
    this.#loadAccounts();
  }

  disconnectedCallback() {
    window.removeEventListener('hashchange', this.#onHashChange);
    this.#transactionsRequest?.abort();
    super.disconnectedCallback();
  }

  render() {
    return html`
      <header>
        <h1>Banca Lit</h1>
        <nav aria-label="Principal">
          ${NAV.map(
            (item) => html`
              <a
                href=${buildDeepLink(item.route)}
                aria-current=${this._route === item.route || (item.route === 'cuentas' && this._route === 'movimientos') ? 'page' : 'false'}
                >${item.label}</a
              >
            `,
          )}
        </nav>
      </header>
      <main>${this.#renderRoute()}</main>
    `;
  }

  #renderRoute() {
    if (this._accountsError) {
      return html`
        <div class="surface receipt" role="alert">
          <p>${this._accountsError}</p>
          <button class="primary" @click=${this.#loadAccounts}>Reintentar</button>
        </div>
      `;
    }

    switch (this._route) {
      case 'movimientos': {
        const account = this._accounts.find((a) => a.id === this._params.cuenta);
        return html`
          <a class="back" href=${buildDeepLink('cuentas')}>← Cuentas</a>
          <h2>Movimientos${account ? html` · ${account.name}` : nothing}</h2>
          <bank-transaction-list
            .transactions=${this._transactions}
            .loading=${this._transactionsLoading}
            .error=${this._transactionsError}
            @retry=${() => this.#loadTransactions(this._params.cuenta)}
          ></bank-transaction-list>
        `;
      }
      case 'transferir':
        return html`
          <h2>Transferir entre mis cuentas</h2>
          ${this._receipt
            ? html`<div class="surface receipt" role="status">
                Transferencia enviada: ${formatCurrency(this._receipt.monto)} · folio <strong>${this._receipt.folio}</strong>
              </div>`
            : nothing}
          <bank-transfer-form
            .accounts=${this._accounts}
            .prefill=${this._params}
            .submitting=${this._submitting}
            .serverError=${this._transferError}
            @transfer-submit=${this.#transfer}
          ></bank-transfer-form>
        `;
      case 'asistente':
        return html`
          <h2>Asistente virtual</h2>
          <bank-assistant
            .accounts=${this._accounts}
            .initialQuery=${this._params.q ?? ''}
            @assistant-navigate=${(e) => (window.location.hash = e.detail.link)}
          ></bank-assistant>
        `;
      default:
        return html`
          <h2>Mis cuentas</h2>
          <div class="grid" @account-select=${this.#openAccount}>
            ${this._accounts.length
              ? this._accounts.map((account) => html`<bank-account-card .account=${account}></bank-account-card>`)
              : html`<p class="muted" role="status">Cargando cuentas…</p>`}
          </div>
        `;
    }
  }

  #syncRoute() {
    const { route, params } = parseDeepLink(window.location.hash);
    this._route = route;
    this._params = params;
    if (route !== 'transferir') this._receipt = null;
    if (route === 'movimientos') this.#loadTransactions(params.cuenta);
  }

  async #loadAccounts() {
    this._accountsError = '';
    try {
      this._accounts = await withRetry(() => this.#api.getAccounts());
    } catch (error) {
      this._accountsError = messageFor(error);
    }
  }

  async #loadTransactions(accountId) {
    // Cancela la petición anterior para que una respuesta tardía no pise a la nueva.
    this.#transactionsRequest?.abort();
    const controller = new AbortController();
    this.#transactionsRequest = controller;

    this._transactionsLoading = true;
    this._transactionsError = '';
    try {
      const { signal } = controller;
      this._transactions = await withRetry(() => this.#api.getTransactions(accountId, { signal }), { signal });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ABORTED') return;
      this._transactions = [];
      this._transactionsError = messageFor(error);
    } finally {
      if (this.#transactionsRequest === controller) this._transactionsLoading = false;
    }
  }

  #openAccount(event) {
    window.location.hash = buildDeepLink('movimientos', { cuenta: event.detail.accountId });
  }

  async #transfer(event) {
    const form = event.currentTarget;
    this._submitting = true;
    this._transferError = '';
    this._receipt = null;
    try {
      // La transferencia no se reintenta en automático: repetirla podría duplicar el cargo.
      const receipt = await this.#api.transfer(event.detail);
      this._receipt = { ...receipt, monto: event.detail.monto };
      form.reset();
      this._accounts = await withRetry(() => this.#api.getAccounts());
    } catch (error) {
      this._transferError = messageFor(error);
    } finally {
      this._submitting = false;
    }
  }
}

customElements.define('banca-app', BancaApp);
