/**
 * Centralized test ID constants for E2E testing and automation.
 * Pattern: {component}-{element}-{identifier}
 */
export const TEST_IDS = {
  // ===== Navigation =====
  SKIP_LINK: 'skip-link',
  NAV_SIDEBAR: 'nav-sidebar',
  NAV_TOPBAR: 'nav-topbar',

  // ===== Search =====
  SEARCH_INPUT: 'search-input',
  SEARCH_SUBMIT: 'search-submit-btn',
  SEARCH_HERO: 'search-hero',

  // ===== Simulation Form =====
  SIM_FORM: 'sim-form',
  SIM_INPUT: 'sim-input',
  SIM_SUBMIT: 'sim-submit-btn',
  SIM_RESET: 'sim-reset-btn',
  SIM_ERROR: 'sim-error',
  SIM_PASTE_BTN: 'sim-paste-btn',

  // ===== Simulation Examples =====
  EXAMPLE_CHIPS: 'example-chips',
  EXAMPLE_CHIP_SWAP: 'example-chip-swap',
  EXAMPLE_CHIP_APPROVE: 'example-chip-approve',
  EXAMPLE_CHIP_TRANSFER: 'example-chip-transfer',

  // ===== Input Preview =====
  INPUT_PREVIEW: 'input-preview',

  // ===== Advanced Options =====
  ADVANCED_OPTIONS: 'advanced-options',
  ADVANCED_OPTIONS_FROM: 'advanced-options-from',

  // ===== Simulation Results =====
  STATUS_BANNER: 'status-banner',
  SUMMARY_GRID: 'summary-grid',
  NET_EFFECT: 'net-effect',
  APPROVALS_LIST: 'approvals-list',
  WARNINGS_LIST: 'warnings-list',
  ACTION_BAR: 'action-bar',

  // ===== Token & Transfer Badges =====
  TOKEN_BADGE: 'token-badge',
  WARNING_CALLOUT: 'warning-callout',

  // ===== Copy Buttons =====
  COPY_BUTTON: 'copy-button',
  COPY_SIMLINK: 'copy-simlink-btn',
  COPY_JSON: 'copy-json-btn',

  // ===== Tables =====
  BLOCKS_TABLE: 'blocks-table',
  BLOCKS_ROW: 'blocks-row',
  TXS_TABLE: 'txs-table',
  TXS_ROW: 'txs-row',
  ADDRESS_TXS_TABLE: 'address-txs-table',

  // ===== Transaction Detail =====
  TX_HEADER: 'tx-header',
  TX_TABS: 'tx-tabs',
  TX_TAB_OVERVIEW: 'tx-tab-overview',
  TX_TAB_TRACE: 'tx-tab-trace',
  TX_TAB_EVENTS: 'tx-tab-events',
  TX_TAB_STATE: 'tx-tab-state',
  TX_OVERVIEW: 'tx-overview',
  TX_TRACE: 'tx-trace',
  TX_EVENTS: 'tx-events',
  TX_STATE_CHANGES: 'tx-state-changes',

  // ===== Debugger =====
  DEBUGGER: 'debugger',
  DEBUGGER_CONTROLS: 'debugger-controls',
  DEBUGGER_STEP_OVER: 'debugger-step-over-btn',
  DEBUGGER_STEP_INTO: 'debugger-step-into-btn',
  DEBUGGER_STEP_OUT: 'debugger-step-out-btn',
  DEBUGGER_CONTINUE: 'debugger-continue-btn',

  // ===== UI Components =====
  BADGE: 'badge',
  TOOLTIP: 'tooltip',
  TOOLTIP_WRAPPER: 'tooltip-wrapper',
  EMPTY_STATE: 'empty-state',
  LOADING_STEPPER: 'loading-stepper',

  // ===== Modals =====
  MODAL_OVERLAY: 'modal-overlay',
  MODAL_CONTENT: 'modal-content',
  MODAL_CLOSE: 'modal-close-btn',

  // ===== Announcements (aria-live regions) =====
  LIVE_REGION: 'live-region',
} as const;

export type TestId = typeof TEST_IDS[keyof typeof TEST_IDS];
