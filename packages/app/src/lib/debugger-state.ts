/**
 * Debugger state management.
 * Manages step navigation, current position, and keyboard shortcuts.
 */

import { createSignal, createMemo, onMount, onCleanup } from 'solid-js'
import type { TraceStep, CallTrace, ExecutionResult } from '@devtool/shared'
import { getSteps, getStepCount, debugTransaction } from './tevm.js'

export type DebuggerMode = 'trace' | 'source' | 'split'

export interface DebuggerState {
  // Navigation
  currentStep: number
  totalSteps: number
  isLoading: boolean
  error: string | null

  // Data
  steps: TraceStep[]
  callTrace: CallTrace | null
  executionResult: ExecutionResult | null

  // UI
  mode: DebuggerMode
  showMemory: boolean
  showStorage: boolean
}

/** Create debugger state for a transaction */
export function createDebuggerState(txHash: string) {
  const [currentStep, setCurrentStep] = createSignal(0)
  const [totalSteps, setTotalSteps] = createSignal(0)
  const [isLoading, setIsLoading] = createSignal(true)
  const [error, setError] = createSignal<string | null>(null)
  const [steps, setSteps] = createSignal<TraceStep[]>([])
  const [executionResult, setExecutionResult] = createSignal<ExecutionResult | null>(null)
  const [mode, setMode] = createSignal<DebuggerMode>('split')
  const [showMemory, setShowMemory] = createSignal(false)
  const [showStorage, setShowStorage] = createSignal(true)

  // Current step data
  const currentStepData = createMemo(() => steps()[currentStep()] ?? null)

  // Find revert step index
  const revertStepIndex = createMemo(() => {
    const s = steps()
    for (let i = s.length - 1; i >= 0; i--) {
      if (s[i].op === 'REVERT' || s[i].error) {
        return i
      }
    }
    return -1
  })

  // Load transaction trace
  async function loadTrace() {
    setIsLoading(true)
    setError(null)

    try {
      // Get full execution result with trace
      const result = await debugTransaction(txHash as `0x${string}`)
      setExecutionResult(result)

      // Get step count and load initial steps
      const count = await getStepCount()
      setTotalSteps(count)

      if (count > 0) {
        // Load first batch of steps (for virtualization)
        const initialSteps = await getSteps(0, Math.min(count, 1000))
        setSteps(initialSteps)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load trace')
    } finally {
      setIsLoading(false)
    }
  }

  // Load more steps on demand (for virtualization)
  async function loadMoreSteps(startIndex: number, count: number) {
    const newSteps = await getSteps(startIndex, count)
    const current = steps()

    // Expand steps array if needed
    if (startIndex + count > current.length) {
      const expanded = [...current]
      for (let i = 0; i < newSteps.length; i++) {
        expanded[startIndex + i] = newSteps[i]
      }
      setSteps(expanded)
    }
  }

  // Navigation functions
  function stepForward() {
    setCurrentStep(s => Math.min(s + 1, totalSteps() - 1))
  }

  function stepBackward() {
    setCurrentStep(s => Math.max(s - 1, 0))
  }

  function stepToIndex(index: number) {
    setCurrentStep(Math.max(0, Math.min(index, totalSteps() - 1)))
  }

  function jumpToRevert() {
    const idx = revertStepIndex()
    if (idx >= 0) {
      setCurrentStep(idx)
    }
  }

  function jumpToStart() {
    setCurrentStep(0)
  }

  function jumpToEnd() {
    setCurrentStep(Math.max(0, totalSteps() - 1))
  }

  // Step over - skip to next call at same or lower depth
  function stepOver() {
    const s = steps()
    const current = currentStepData()
    if (!current) return

    const depth = current.depth
    for (let i = currentStep() + 1; i < s.length; i++) {
      if (s[i].depth <= depth) {
        setCurrentStep(i)
        return
      }
    }
    // If no step found, go to end
    setCurrentStep(s.length - 1)
  }

  // Step up - return to caller
  function stepUp() {
    const s = steps()
    const current = currentStepData()
    if (!current || current.depth === 0) return

    const targetDepth = current.depth - 1
    for (let i = currentStep() + 1; i < s.length; i++) {
      if (s[i].depth === targetDepth) {
        setCurrentStep(i)
        return
      }
    }
  }

  // Keyboard shortcuts
  function handleKeyDown(e: KeyboardEvent) {
    // Ignore if typing in input
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return
    }

    switch (e.key.toLowerCase()) {
      case 'j':
        e.preventDefault()
        stepForward()
        break
      case 'k':
        e.preventDefault()
        stepBackward()
        break
      case 'o':
        e.preventDefault()
        stepOver()
        break
      case 'u':
        e.preventDefault()
        stepUp()
        break
      case 'r':
        e.preventDefault()
        jumpToRevert()
        break
      case 'home':
        e.preventDefault()
        jumpToStart()
        break
      case 'end':
        e.preventDefault()
        jumpToEnd()
        break
    }
  }

  // Setup keyboard listener
  function setupKeyboardShortcuts() {
    onMount(() => {
      document.addEventListener('keydown', handleKeyDown)
    })
    onCleanup(() => {
      document.removeEventListener('keydown', handleKeyDown)
    })
  }

  return {
    // Reactive state
    currentStep,
    totalSteps,
    isLoading,
    error,
    steps,
    executionResult,
    mode,
    showMemory,
    showStorage,
    currentStepData,
    revertStepIndex,

    // Actions
    loadTrace,
    loadMoreSteps,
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
  }
}

export type DebuggerStateReturn = ReturnType<typeof createDebuggerState>
