import { createDebuggerState } from '../../lib/debugger-state';
import DebuggerLayout from './DebuggerLayout';

interface DebuggerPageContentProps {
	txHash: string;
}

export default function DebuggerPageContent(props: DebuggerPageContentProps) {
	const state = createDebuggerState(props.txHash);

	return <DebuggerLayout state={state} txHash={props.txHash} />;
}
