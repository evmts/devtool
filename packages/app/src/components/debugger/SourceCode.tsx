/**
 * Source code panel - displays contract source with highlighted current line.
 * Falls back to disassembly for unverified contracts.
 */

import { toAddress } from '@devtool/shared';
import { For, Show, createEffect, createMemo, createSignal } from 'solid-js';
import type { DebuggerStateReturn } from '../../lib/debugger-state';

interface SourceCodeProps {
	state: DebuggerStateReturn;
}

// Common EVM opcodes with descriptions for disassembly view
const OPCODE_DESCRIPTIONS: Record<string, string> = {
	STOP: 'Halts execution',
	ADD: 'Addition operation',
	MUL: 'Multiplication operation',
	SUB: 'Subtraction operation',
	DIV: 'Integer division operation',
	SDIV: 'Signed integer division',
	MOD: 'Modulo operation',
	SMOD: 'Signed modulo',
	ADDMOD: 'Addition modulo',
	MULMOD: 'Multiplication modulo',
	EXP: 'Exponential operation',
	SIGNEXTEND: 'Sign extend',
	LT: 'Less-than comparison',
	GT: 'Greater-than comparison',
	SLT: 'Signed less-than',
	SGT: 'Signed greater-than',
	EQ: 'Equality comparison',
	ISZERO: 'Simple not operator',
	AND: 'Bitwise AND',
	OR: 'Bitwise OR',
	XOR: 'Bitwise XOR',
	NOT: 'Bitwise NOT',
	BYTE: 'Retrieve single byte',
	SHL: 'Shift left',
	SHR: 'Shift right',
	SAR: 'Arithmetic shift right',
	SHA3: 'Keccak-256 hash',
	ADDRESS: 'Current address',
	BALANCE: 'Get balance',
	ORIGIN: 'Transaction origin',
	CALLER: 'Message caller',
	CALLVALUE: 'Message value',
	CALLDATALOAD: 'Load calldata',
	CALLDATASIZE: 'Calldata size',
	CALLDATACOPY: 'Copy calldata',
	CODESIZE: 'Code size',
	CODECOPY: 'Copy code',
	GASPRICE: 'Gas price',
	EXTCODESIZE: 'External code size',
	EXTCODECOPY: 'Copy external code',
	RETURNDATASIZE: 'Return data size',
	RETURNDATACOPY: 'Copy return data',
	EXTCODEHASH: 'External code hash',
	BLOCKHASH: 'Block hash',
	COINBASE: 'Block beneficiary',
	TIMESTAMP: 'Block timestamp',
	NUMBER: 'Block number',
	DIFFICULTY: 'Block difficulty',
	GASLIMIT: 'Block gas limit',
	CHAINID: 'Chain ID',
	SELFBALANCE: 'Contract balance',
	BASEFEE: 'Base fee',
	POP: 'Remove from stack',
	MLOAD: 'Load from memory',
	MSTORE: 'Store to memory',
	MSTORE8: 'Store byte to memory',
	SLOAD: 'Load from storage',
	SSTORE: 'Store to storage',
	JUMP: 'Unconditional jump',
	JUMPI: 'Conditional jump',
	PC: 'Program counter',
	MSIZE: 'Memory size',
	GAS: 'Remaining gas',
	JUMPDEST: 'Jump destination',
	PUSH1: 'Push 1 byte',
	DUP1: 'Duplicate 1st item',
	SWAP1: 'Swap 1st and 2nd',
	LOG0: 'Log with 0 topics',
	LOG1: 'Log with 1 topic',
	LOG2: 'Log with 2 topics',
	LOG3: 'Log with 3 topics',
	LOG4: 'Log with 4 topics',
	CREATE: 'Create contract',
	CALL: 'Message call',
	CALLCODE: 'Message call (code)',
	RETURN: 'Return from call',
	DELEGATECALL: 'Delegate call',
	CREATE2: 'Create2 contract',
	STATICCALL: 'Static call',
	REVERT: 'Revert execution',
	INVALID: 'Invalid opcode',
	SELFDESTRUCT: 'Destroy contract',
};

export default function SourceCode(props: SourceCodeProps) {
	const { state } = props;

	const currentStep = () => state.currentStepData();
	const currentAddress = createMemo(() => currentStep()?.address?.toLowerCase());
	const currentArtifact = createMemo(() => {
		const address = currentAddress();
		if (!address) return undefined;
		try {
			return state.artifacts().get(toAddress(address as `0x${string}`));
		} catch {
			return undefined;
		}
	});
	const currentBundle = createMemo(() => {
		const address = currentAddress();
		if (!address) return undefined;
		try {
			return state.sourceBundles().get(toAddress(address as `0x${string}`));
		} catch {
			return undefined;
		}
	});

	const [selectedFile, setSelectedFile] = createSignal<string | null>(null);

	const currentSource = createMemo(() => {
		const file = selectedFile();
		const artifact = currentArtifact();
		if (!file || !artifact?.sources) return undefined;
		return artifact.sources[file];
	});

	// Parse source into lines
	const sourceLines = createMemo(() => {
		const source = currentSource();
		if (source) {
			return source.split('\n');
		}
		return [];
	});

	// Get current source line from step's sourceMap
	const currentSourceLine = createMemo(() => {
		const step = currentStep();
		return step?.sourceMap?.line ?? null;
	});

	const sourceFiles = createMemo(() => {
		const artifact = currentArtifact();
		return artifact?.sources ? Object.keys(artifact.sources) : [];
	});

	createEffect(() => {
		const files = sourceFiles();
		if (files.length === 0) {
			setSelectedFile(null);
			return;
		}

		const stepFile = currentStep()?.sourceMap?.file;
		if (stepFile && files.includes(stepFile)) {
			setSelectedFile(stepFile);
			return;
		}

		if (!selectedFile() || (selectedFile() && !files.includes(selectedFile() ?? ''))) {
			setSelectedFile(files[0]);
		}
	});

	// Generate disassembly from steps if no source
	const disassemblyLines = createMemo(() => {
		if (currentSource()) return [];

		const steps = state.steps();
		const lines: Array<{ pc: number; op: string; description: string }> = [];
		const seenPcs = new Set<number>();

		for (const step of steps) {
			if (!seenPcs.has(step.pc)) {
				seenPcs.add(step.pc);
				const desc = OPCODE_DESCRIPTIONS[step.op] || '';
				lines.push({ pc: step.pc, op: step.op, description: desc });
			}
		}

		return lines.sort((a, b) => a.pc - b.pc);
	});

	// Current PC for highlighting in disassembly
	const currentPc = () => currentStep()?.pc ?? null;

	const statusBadge = createMemo(() => {
		if (state.isSourceMapping()) return { label: 'Compiling', className: 'badge-warning' };
		const artifact = currentArtifact();
		if (!artifact?.verified) return { label: 'Unverified', className: 'badge-error' };
		const bundle = currentBundle();
		if (!bundle) return { label: 'Unverified', className: 'badge-error' };
		if (bundle.status === 'missing') return { label: 'Missing', className: 'badge-error' };
		if (bundle.status === 'mismatch') return { label: 'Mismatch', className: 'badge-warning' };
		if (bundle.status === 'error') return { label: 'Error', className: 'badge-error' };
		return { label: 'Mapped', className: 'badge-success' };
	});

	return (
		<div class="source-code">
			<div class="panel-header" style={{ gap: '12px' }}>
				<span>{currentSource() ? currentArtifact()?.name || 'Source Code' : 'Disassembly'}</span>
				<span class={`badge ${statusBadge().className}`} style={{ 'font-size': '10px' }}>
					{statusBadge().label}
				</span>
				<Show when={currentStep()}>
					<span class="font-mono text-muted" style={{ 'margin-left': 'auto' }}>
						PC: {currentStep()?.pc}
					</span>
				</Show>
			</div>

			<div class="panel-content font-mono" style={{ 'font-size': '13px', padding: '8px 0' }}>
				<Show when={sourceFiles().length > 1 && currentSource()}>
					<div style={{ padding: '0 12px 8px 12px' }}>
						<select
							class="select"
							value={selectedFile() ?? undefined}
							onChange={(event) => setSelectedFile(event.currentTarget.value)}
						>
							<For each={sourceFiles()}>{(file) => <option value={file}>{file}</option>}</For>
						</select>
					</div>
				</Show>
				<Show
					when={currentSource()}
					fallback={
						<div>
							<For each={disassemblyLines()}>
								{(line) => (
									<div class="disasm-line" classList={{ active: line.pc === currentPc() }}>
										<span class="disasm-pc">{line.pc.toString(16).padStart(4, '0')}</span>
										<span class="disasm-op">{line.op}</span>
										<span class="disasm-desc">{line.description}</span>
									</div>
								)}
							</For>
						</div>
					}
				>
					<div>
						<For each={sourceLines()}>
							{(line, index) => (
								<div
									class="source-line"
									classList={{ active: index() + 1 === currentSourceLine() }}
								>
									<span class="line-number">{index() + 1}</span>
									<span class="line-content">
										<pre>{line || ' '}</pre>
									</span>
								</div>
							)}
						</For>
					</div>
				</Show>
			</div>
		</div>
	);
}
