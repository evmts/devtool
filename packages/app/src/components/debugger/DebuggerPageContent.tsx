import DebuggerLayout from "./DebuggerLayout";
import { createDebuggerState } from "../../lib/debugger-state";

interface DebuggerPageContentProps {
  txHash: string;
}

export default function DebuggerPageContent(props: DebuggerPageContentProps) {
  const state = createDebuggerState(props.txHash);

  return (
    <DebuggerLayout
      state={state}
      txHash={props.txHash}
      source={undefined}
      contractName={undefined}
    />
  );
}
