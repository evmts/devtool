/**
 * Debugger state management.
 * Manages step navigation, current position, and keyboard shortcuts.
 */

import type {
	Address,
	CallTrace,
	ContractArtifact,
	ExecutionResult,
	Hash,
	TraceStep,
} from '@devtool/shared';
import { BASE_CHAIN_ID } from '@devtool/shared';
import { createMemo, createSignal } from 'solid-js';
import { fetchContractArtifacts } from './contracts.js';
import type { SourceMapBundle } from './source-map-types.js';
import { requestSourceMapBundles } from './sw-register.js';
import { debugTransaction, getStepCount, getSteps } from './tevm.js';

/** Threshold for preloading more steps (when within N steps of loaded range) */
const PRELOAD_THRESHOLD = 100;
/** Batch size for loading steps */
const STEP_BATCH_SIZE = 500;

export type DebuggerMode = 'trace' | 'source' | 'split';

export interface DebuggerState {
	// Navigation
	currentStep: number;
	totalSteps: number;
	isLoading: boolean;
	error: string | null;

	// Data
	steps: TraceStep[];
	callTrace: CallTrace | null;
	executionResult: ExecutionResult | null;
	artifacts: Map<Address, ContractArtifact>;
	sourceBundles: Map<Address, SourceMapBundle>;
	isSourceMapping: boolean;

	// UI
	mode: DebuggerMode;
	showMemory: boolean;
	showStorage: boolean;
}

/** Create debugger state for a transaction */
export function createDebuggerState(txHash: string) {
	const [currentStep, setCurrentStep] = createSignal(0);
	const [totalSteps, setTotalSteps] = createSignal(0);
	const [isLoading, setIsLoading] = createSignal(true);
	const [error, setError] = createSignal<string | null>(null);
	const [steps, setSteps] = createSignal<TraceStep[]>([]);
	const [executionResult, setExecutionResult] = createSignal<ExecutionResult | null>(null);
	const [artifacts, setArtifacts] = createSignal<Map<Address, ContractArtifact>>(new Map());
	const [sourceBundles, setSourceBundles] = createSignal<Map<Address, SourceMapBundle>>(new Map());
	const [isSourceMapping, setIsSourceMapping] = createSignal(false);
	const [mode, setMode] = createSignal<DebuggerMode>('split');
	const [showMemory, setShowMemory] = createSignal(false);
	const [showStorage, setShowStorage] = createSignal(true);

	// Track loaded range for virtualization
	const [loadedStart, setLoadedStart] = createSignal(0);
	const [loadedEnd, setLoadedEnd] = createSignal(0);
	const [isLoadingMore, setIsLoadingMore] = createSignal(false);

	// Track in-flight loading promise to allow awaiting
	let loadingPromise: Promise<void> | null = null;

	// Current step data
	const currentStepData = createMemo(() => steps()[currentStep()] ?? null);

	// Find revert step index
	const revertStepIndex = createMemo(() => {
		const s = steps();
		for (let i = s.length - 1; i >= 0; i--) {
			if (s[i].op === 'REVERT' || s[i].error) {
				return i;
			}
		}
		return -1;
	});

	// Load transaction trace
	async function loadTrace() {
		setIsLoading(true);
		setError(null);

		try {
			// Get full execution result with trace
			const result = await debugTransaction(txHash as Hash);
			setExecutionResult(result);

			// Get step count and load initial steps
			const count = await getStepCount();
			setTotalSteps(count);

			if (count > 0) {
				// Load first batch of steps
				const batchSize = Math.min(count, STEP_BATCH_SIZE);
				const initialSteps = await getSteps(0, batchSize);
				setSteps(applySourceMaps(initialSteps, sourceBundles()));
				setLoadedStart(0);
				setLoadedEnd(batchSize);
			}

			if (result.callTrace) {
				const addresses = collectCallAddresses(result.callTrace);
				if (addresses.length > 0) {
					const artifactsMap = await fetchContractArtifacts(addresses);
					setArtifacts(artifactsMap);
					loadSourceMaps(addresses);
				}
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to load trace');
		} finally {
			setIsLoading(false);
		}
	}

	// Load more steps on demand (for virtualization)
	// Returns a promise that resolves when loading is complete
	function loadMoreSteps(startIndex: number, count: number): Promise<void> {
		// If already loading, return the existing promise
		if (loadingPromise) return loadingPromise;

		setIsLoadingMore(true);

		loadingPromise = (async () => {
			try {
				const newSteps = await getSteps(startIndex, count);
				const current = steps();

				// Create sparse array if needed or expand existing
				const maxIndex = startIndex + newSteps.length;
				const newLength = Math.max(current.length, maxIndex);
				const expanded: TraceStep[] = new Array(newLength);

				// Copy existing steps
				for (let i = 0; i < current.length; i++) {
					if (current[i]) expanded[i] = current[i];
				}

				// Add new steps
				for (let i = 0; i < newSteps.length; i++) {
					expanded[startIndex + i] = applySourceMapToStep(newSteps[i], sourceBundles());
				}

				setSteps(expanded);

				// Update loaded range
				const newStart = Math.min(loadedStart(), startIndex);
				const newEnd = Math.max(loadedEnd(), startIndex + newSteps.length);
				setLoadedStart(newStart);
				setLoadedEnd(newEnd);
			} finally {
				setIsLoadingMore(false);
				loadingPromise = null;
			}
		})();

		return loadingPromise;
	}

	// Ensure step at index is loaded, loading more if needed
	async function ensureStepLoaded(targetIndex: number): Promise<void> {
		// If a load is already in progress, wait for it to complete first
		if (loadingPromise) {
			await loadingPromise;
		}

		const start = loadedStart();
		const end = loadedEnd();
		const total = totalSteps();

		// Check if we need to load more steps
		if (targetIndex < start) {
			// Need to load earlier steps
			const loadStart = Math.max(0, targetIndex - STEP_BATCH_SIZE / 2);
			const loadCount = Math.min(STEP_BATCH_SIZE, start - loadStart);
			if (loadCount > 0) {
				await loadMoreSteps(loadStart, loadCount);
			}
		} else if (targetIndex >= end) {
			// Need to load later steps
			const loadStart = end;
			const loadCount = Math.min(STEP_BATCH_SIZE, total - end);
			if (loadCount > 0) {
				await loadMoreSteps(loadStart, loadCount);
			}
		} else if (targetIndex >= end - PRELOAD_THRESHOLD && end < total) {
			// Preload more steps as we approach the end
			const loadCount = Math.min(STEP_BATCH_SIZE, total - end);
			if (loadCount > 0) {
				loadMoreSteps(end, loadCount); // Fire and forget
			}
		}
	}

	// Navigation functions
	function stepForward() {
		const nextStep = Math.min(currentStep() + 1, totalSteps() - 1);
		ensureStepLoaded(nextStep);
		setCurrentStep(nextStep);
	}

	function stepBackward() {
		const prevStep = Math.max(currentStep() - 1, 0);
		ensureStepLoaded(prevStep);
		setCurrentStep(prevStep);
	}

	function stepToIndex(index: number) {
		const clampedIndex = Math.max(0, Math.min(index, totalSteps() - 1));
		ensureStepLoaded(clampedIndex);
		setCurrentStep(clampedIndex);
	}

	function jumpToRevert() {
		const idx = revertStepIndex();
		if (idx >= 0) {
			ensureStepLoaded(idx);
			setCurrentStep(idx);
		}
	}

	function jumpToStart() {
		ensureStepLoaded(0);
		setCurrentStep(0);
	}

	function jumpToEnd() {
		const endIdx = Math.max(0, totalSteps() - 1);
		ensureStepLoaded(endIdx);
		setCurrentStep(endIdx);
	}

	// Step over - skip to next call at same or lower depth
	async function stepOver() {
		const current = currentStepData();
		if (!current) return;

		const depth = current.depth;
		const total = totalSteps();
		let searchIdx = currentStep() + 1;

		// May need to load more steps to find target
		while (searchIdx < total) {
			await ensureStepLoaded(searchIdx);
			const s = steps();

			// Search within loaded range
			for (let i = searchIdx; i < Math.min(s.length, total); i++) {
				if (s[i] && s[i].depth <= depth) {
					setCurrentStep(i);
					return;
				}
			}

			// Continue searching in next batch
			searchIdx = s.length;
		}

		// If no step found, go to end
		setCurrentStep(total - 1);
	}

	// Step up - return to caller
	async function stepUp() {
		const current = currentStepData();
		if (!current || current.depth === 0) return;

		const targetDepth = current.depth - 1;
		const total = totalSteps();
		let searchIdx = currentStep() + 1;

		// May need to load more steps to find target
		while (searchIdx < total) {
			await ensureStepLoaded(searchIdx);
			const s = steps();

			// Search within loaded range
			for (let i = searchIdx; i < Math.min(s.length, total); i++) {
				if (s[i] && s[i].depth === targetDepth) {
					setCurrentStep(i);
					return;
				}
			}

			// Continue searching in next batch
			searchIdx = s.length;
		}
	}

	// Keyboard shortcuts
	function handleKeyDown(e: KeyboardEvent) {
		// Ignore if typing in input
		if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
			return;
		}

		switch (e.key.toLowerCase()) {
			case 'j':
				e.preventDefault();
				stepForward();
				break;
			case 'k':
				e.preventDefault();
				stepBackward();
				break;
			case 'o':
				e.preventDefault();
				stepOver();
				break;
			case 'u':
				e.preventDefault();
				stepUp();
				break;
			case 'r':
				e.preventDefault();
				jumpToRevert();
				break;
			case 'home':
				e.preventDefault();
				jumpToStart();
				break;
			case 'end':
				e.preventDefault();
				jumpToEnd();
				break;
		}
	}

	// Setup keyboard listener - returns cleanup function
	// Must be called during component setup, not inside onMount
	function setupKeyboardShortcuts(): () => void {
		document.addEventListener('keydown', handleKeyDown);
		return () => document.removeEventListener('keydown', handleKeyDown);
	}

	async function loadSourceMaps(addresses: Address[]): Promise<void> {
		if (addresses.length === 0) return;
		setIsSourceMapping(true);
		try {
			const bundles = await requestSourceMapBundles({
				chainId: BASE_CHAIN_ID,
				addresses,
			});

			const bundleMap = new Map<Address, SourceMapBundle>();
			for (const bundle of bundles) {
				bundleMap.set(bundle.address.toLowerCase() as Address, bundle);
			}

			setSourceBundles(bundleMap);

			if (bundleMap.size > 0) {
				setSteps((current) => applySourceMaps(current, bundleMap));
			}
		} catch {
			setSourceBundles(new Map());
		} finally {
			setIsSourceMapping(false);
		}
	}

	return {
		// Reactive state
		currentStep,
		totalSteps,
		isLoading,
		error,
		steps,
		executionResult,
		artifacts,
		sourceBundles,
		isSourceMapping,
		mode,
		showMemory,
		showStorage,
		currentStepData,
		revertStepIndex,
		loadedStart,
		loadedEnd,
		isLoadingMore,

		// Actions
		loadTrace,
		loadMoreSteps,
		ensureStepLoaded,
		stepForward,
		stepBackward,
		stepToIndex,
		jumpToRevert,
		jumpToStart,
		jumpToEnd,
		stepOver,
		stepUp,
		setMode,
		setShowMemory,
		setShowStorage,
		setupKeyboardShortcuts,
	};
}

function collectCallAddresses(call: CallTrace): Address[] {
	const addresses = new Set<Address>();

	if (call.to) addresses.add(call.to.toLowerCase() as Address);
	if (call.createdAddress) addresses.add(call.createdAddress.toLowerCase() as Address);

	for (const child of call.children) {
		for (const addr of collectCallAddresses(child)) {
			addresses.add(addr);
		}
	}

	return Array.from(addresses);
}

function applySourceMapToStep(step: TraceStep, bundles: Map<Address, SourceMapBundle>): TraceStep {
	if (!step.address) return step;
	const bundle = bundles.get(step.address.toLowerCase() as Address);
	if (!bundle || bundle.status !== 'ready') return step;

	const sourceMap = bundle.pcMap[step.pc];
	if (!sourceMap) return step;

	return { ...step, sourceMap };
}

function applySourceMaps(steps: TraceStep[], bundles: Map<Address, SourceMapBundle>): TraceStep[] {
	if (bundles.size === 0) return steps;

	const updated: TraceStep[] = new Array(steps.length);
	for (let i = 0; i < steps.length; i++) {
		const step = steps[i];
		if (!step) continue;
		updated[i] = applySourceMapToStep(step, bundles);
	}
	return updated;
}

export type DebuggerStateReturn = ReturnType<typeof createDebuggerState>;
