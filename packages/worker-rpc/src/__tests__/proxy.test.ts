import { describe, expect, it } from 'vitest';
import { extractResult } from '../proxy.js';

describe('proxy helpers', () => {
	it('extracts results from JSON-RPC responses', () => {
		expect(extractResult({ jsonrpc: '2.0', id: 1, result: 'ok' })).toBe('ok');
		expect(extractResult({ jsonrpc: '2.0', id: 1, error: { code: -1, message: 'fail' } })).toBe(
			undefined
		);
	});
});
