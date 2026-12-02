import { css } from 'lit';

/**
 * Estilos comunes. Las variables --bk-* vienen del documento y atraviesan el
 * Shadow DOM, así que cualquier página puede tematizar los componentes.
 */
export const sharedStyles = css`
  :host {
    font-family: var(--bk-font, system-ui, sans-serif);
    color: var(--bk-text, #14213d);
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  .surface {
    background: var(--bk-surface, #fff);
    border: 1px solid var(--bk-border, #dde3ec);
    border-radius: var(--bk-radius, 12px);
  }
  .muted {
    color: var(--bk-muted, #5c677d);
  }
  button.primary {
    font: inherit;
    font-weight: 600;
    border: 0;
    border-radius: 999px;
    padding: 0.65rem 1.25rem;
    background: var(--bk-primary, #0b5cad);
    color: var(--bk-primary-text, #fff);
    cursor: pointer;
  }
  button.primary:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  button:focus-visible,
  a:focus-visible,
  input:focus-visible,
  select:focus-visible {
    outline: 3px solid var(--bk-primary, #0b5cad);
    outline-offset: 2px;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
`;
