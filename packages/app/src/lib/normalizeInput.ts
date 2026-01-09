import type { Address, Hex } from 'viem';

export type InputType =
  | 'tx_hash'
  | 'signed_rlp'
  | 'json_rpc'
  | 'calldata_with_address'
  | 'raw_hex'
  | 'unknown';

export interface ParsedInput {
  to?: Address;
  from?: Address;
  value?: bigint;
  data?: Hex;
  nonce?: number;
  gas?: bigint;
  gasPrice?: bigint;
  maxFeePerGas?: bigint;
  maxPriorityFeePerGas?: bigint;
  hash?: Hex;
}

export interface DetectionResult {
  type: InputType;
  label: string;
  parsed: ParsedInput;
  error?: string;
}

/**
 * Detect the type of simulation input and parse it.
 * Supports 5 input formats:
 * 1. Transaction hash (0x + 64 hex chars)
 * 2. Signed RLP transaction
 * 3. JSON-RPC params object
 * 4. Calldata with address (to + data fields)
 * 5. Raw hex calldata
 */
export function detectInputType(input: string): DetectionResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return {
      type: 'unknown',
      label: 'Empty',
      parsed: {},
      error: 'Please enter a transaction hash, calldata, or JSON params',
    };
  }

  // 1. Transaction hash: 0x + 64 hex chars
  if (/^0x[a-fA-F0-9]{64}$/.test(trimmed)) {
    return {
      type: 'tx_hash',
      label: 'Transaction Hash',
      parsed: { hash: trimmed as Hex },
    };
  }

  // 2. Try JSON-RPC params
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const json = JSON.parse(trimmed);
      const params = Array.isArray(json) ? json[0] : json;

      if (params && (params.to || params.data)) {
        return {
          type: 'json_rpc',
          label: 'JSON-RPC Transaction',
          parsed: normalizeJsonRpcParams(params),
        };
      }
    } catch {
      // Not valid JSON, continue to other checks
    }
  }

  // 3. Signed RLP transaction (EIP-2718 type prefix or legacy RLP)
  // EIP-1559: 0x02, EIP-2930: 0x01, Legacy: 0xf8, 0xf9
  if (/^0x(02|01|f[89a-f])[a-fA-F0-9]+$/i.test(trimmed)) {
    // This is likely a signed transaction
    // In a real implementation, we'd decode the RLP here
    return {
      type: 'signed_rlp',
      label: 'Signed Transaction',
      parsed: {
        data: trimmed as Hex,
      },
    };
  }

  // 4. Check for address (0x + 40 hex) followed by calldata
  // Format: "0x<address>\n0x<calldata>" or just address then data
  const addressMatch = trimmed.match(/^(0x[a-fA-F0-9]{40})\s+(0x[a-fA-F0-9]*)$/);
  if (addressMatch) {
    return {
      type: 'calldata_with_address',
      label: 'Contract Call',
      parsed: {
        to: addressMatch[1] as Address,
        data: addressMatch[2] as Hex || '0x',
      },
    };
  }

  // 5. Raw hex calldata
  if (/^0x[a-fA-F0-9]*$/.test(trimmed)) {
    // If it's exactly 40 chars, it's probably an address (but we treat as raw hex)
    // If it has a function selector (8+ hex after 0x), it's calldata
    const hexContent = trimmed.slice(2);

    if (hexContent.length >= 8) {
      const selector = trimmed.slice(0, 10);
      return {
        type: 'raw_hex',
        label: 'Raw Calldata',
        parsed: {
          data: trimmed as Hex,
        },
      };
    }

    // Very short hex, might be incomplete
    return {
      type: 'raw_hex',
      label: 'Raw Hex',
      parsed: {
        data: trimmed as Hex,
      },
    };
  }

  return {
    type: 'unknown',
    label: 'Unknown Format',
    parsed: {},
    error: 'Could not detect input type. Try a tx hash, JSON params, or hex calldata.',
  };
}

/**
 * Normalize JSON-RPC transaction params to our standard format.
 */
function normalizeJsonRpcParams(params: Record<string, unknown>): ParsedInput {
  const parsed: ParsedInput = {};

  if (typeof params.to === 'string') {
    parsed.to = params.to as Address;
  }

  if (typeof params.from === 'string') {
    parsed.from = params.from as Address;
  }

  if (typeof params.data === 'string') {
    parsed.data = params.data as Hex;
  } else if (typeof params.input === 'string') {
    // Some formats use 'input' instead of 'data'
    parsed.data = params.input as Hex;
  }

  if (params.value !== undefined) {
    parsed.value = toBigInt(params.value);
  }

  if (params.gas !== undefined) {
    parsed.gas = toBigInt(params.gas);
  }

  if (params.gasPrice !== undefined) {
    parsed.gasPrice = toBigInt(params.gasPrice);
  }

  if (params.maxFeePerGas !== undefined) {
    parsed.maxFeePerGas = toBigInt(params.maxFeePerGas);
  }

  if (params.maxPriorityFeePerGas !== undefined) {
    parsed.maxPriorityFeePerGas = toBigInt(params.maxPriorityFeePerGas);
  }

  if (typeof params.nonce === 'number') {
    parsed.nonce = params.nonce;
  } else if (typeof params.nonce === 'string') {
    parsed.nonce = parseInt(params.nonce, params.nonce.startsWith('0x') ? 16 : 10);
  }

  return parsed;
}

/**
 * Convert various value types to bigint.
 */
function toBigInt(value: unknown): bigint | undefined {
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number') {
    return BigInt(value);
  }
  if (typeof value === 'string') {
    if (value.startsWith('0x')) {
      return BigInt(value);
    }
    return BigInt(value);
  }
  return undefined;
}

/**
 * Format a hex value for display (truncated with ellipsis).
 */
export function formatHex(hex: string, maxLength = 10): string {
  if (hex.length <= maxLength) {
    return hex;
  }
  const start = hex.slice(0, 6);
  const end = hex.slice(-4);
  return `${start}...${end}`;
}

/**
 * Format a bigint value as ETH.
 */
export function formatEth(value: bigint): string {
  const eth = Number(value) / 1e18;
  if (eth === 0) return '0 ETH';
  if (eth < 0.0001) return '<0.0001 ETH';
  return `${eth.toFixed(4)} ETH`;
}
