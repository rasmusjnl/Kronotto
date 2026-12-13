import { useEffect, useId, useRef, type ReactNode } from "react";
import "./ConfirmDialog.css";

type ConfirmDialogProps = {
  title: string;
  children?: ReactNode;
  actions: ReactNode;
  onCancel: () => void;
};

export function ConfirmDialog({ title, children, actions, onCancel }: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="dialog-actions">{actions}</div>
    </dialog>
  );
}
