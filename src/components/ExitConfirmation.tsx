import { ConfirmDialog } from "./ConfirmDialog";
import { formatTime } from "../utils/format-time";

type ExitConfirmationProps = {
  discardOnly: boolean;
  elapsedMs: number;
  onContinue: () => void;
  onDiscard: () => void;
  onStop: () => void;
};

export function ExitConfirmation({
  discardOnly,
  elapsedMs,
  onContinue,
  onDiscard,
  onStop,
}: ExitConfirmationProps) {
  return (
    <ConfirmDialog
      title={discardOnly ? "Discard workout?" : "End workout?"}
      onCancel={onContinue}
      actions={
        <>
          <button type="button" className="primary" onClick={onContinue}>
            Keep going
          </button>
          {!discardOnly && (
            <button type="button" onClick={onStop}>
              Save as stopped early
            </button>
          )}
          <button type="button" className="danger" onClick={onDiscard}>
            Discard workout
          </button>
        </>
      }
    >
      <p>
        Elapsed <strong>{formatTime(elapsedMs)}</strong>
      </p>
    </ConfirmDialog>
  );
}
