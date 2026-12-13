import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import "./InstallGuide.css";

export function InstallGuide() {
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  return (
    <>
      <button className="install-button" type="button" onClick={() => setInstallGuideOpen(true)}>
        Add to Home Screen
      </button>
      {installGuideOpen && (
        <ConfirmDialog
          title="Add to Home Screen"
          onCancel={() => setInstallGuideOpen(false)}
          actions={
            <button className="primary" type="button" onClick={() => setInstallGuideOpen(false)}>
              Done
            </button>
          }
        >
          <ol className="install-steps">
            <li>
              Open this page in Safari on your iPhone and tap <strong>Share</strong>.
            </li>
            <li>
              Tap <strong>Add to Home Screen</strong>, leave <strong>Open as Web App</strong> on if
              shown, then tap <strong>Add</strong>.
            </li>
            <li>
              Open Kronotto from your Home Screen while online. On the mode picker, wait for a
              checkmark in the phone icon beside the speaker (<strong>Offline ready</strong>).
            </li>
          </ol>
        </ConfirmDialog>
      )}
    </>
  );
}
