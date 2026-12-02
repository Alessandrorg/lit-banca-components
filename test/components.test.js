import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/components/bank-transfer-form.js';
import '../src/components/bank-account-card.js';

const accounts = [
  { id: 'nomina', name: 'Cuenta Nómina', type: 'Débito', number: '4152313400001234', balance: 1000 },
  { id: 'ahorro', name: 'Ahorro', type: 'Ahorro', number: '4152313400005678', balance: 500 },
];

async function mount(tag, props) {
  const element = Object.assign(document.createElement(tag), props);
  document.body.append(element);
  await element.updateComplete;
  return element;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('<bank-transfer-form>', () => {
  it('muestra los datos precargados desde un deep link', async () => {
    const form = await mount('bank-transfer-form', { accounts, prefill: { origen: 'nomina', destino: 'ahorro', monto: 250 } });
    const root = form.shadowRoot;
    expect(root.querySelector('#monto').value).toBe('250');
    expect(root.querySelector('#origen option[value="nomina"]').selected).toBe(true);
    expect(root.querySelector('#destino option[value="ahorro"]').selected).toBe(true);
  });

  it('valida antes de emitir y muestra los errores en su campo', async () => {
    const form = await mount('bank-transfer-form', { accounts, prefill: { origen: 'nomina', destino: 'nomina', monto: 5000 } });
    const onSubmit = vi.fn();
    form.addEventListener('transfer-submit', onSubmit);

    form.shadowRoot.querySelector('form').requestSubmit();
    await form.updateComplete;

    expect(onSubmit).not.toHaveBeenCalled();
    expect(form.shadowRoot.querySelector('#destino-error').textContent).toMatch(/distinta/);
    expect(form.shadowRoot.querySelector('#monto').getAttribute('aria-invalid')).toBe('true');
  });

  it('emite transfer-submit con los datos normalizados cuando son válidos', async () => {
    const form = await mount('bank-transfer-form', {
      accounts,
      prefill: { origen: 'nomina', destino: 'ahorro', monto: 100, concepto: '  Renta  ' },
    });
    const onSubmit = vi.fn();
    form.addEventListener('transfer-submit', onSubmit);

    form.shadowRoot.querySelector('form').requestSubmit();

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0][0].detail).toEqual({ origen: 'nomina', destino: 'ahorro', monto: 100, concepto: 'Renta' });
  });
});

describe('<bank-account-card>', () => {
  it('enmascara el número de cuenta y emite account-select al activarse', async () => {
    const card = await mount('bank-account-card', { account: accounts[0] });
    const onSelect = vi.fn();
    document.addEventListener('account-select', onSelect);

    const button = card.shadowRoot.querySelector('button');
    expect(button.textContent).toContain('•••• 1234');
    expect(button.textContent).not.toContain('4152313400001234');

    button.click();
    expect(onSelect.mock.calls[0][0].detail).toEqual({ accountId: 'nomina' });
    document.removeEventListener('account-select', onSelect);
  });
});
