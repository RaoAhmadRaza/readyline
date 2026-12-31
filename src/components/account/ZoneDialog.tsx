import { useMemo, useState, type FormEvent } from "react";
import { AppDialog } from "@/components/app-dialog/AppDialog";

type ZoneProps = { value: string; isOpen: boolean; onClose: () => void; onChoose: (timeZone: string) => void };

function ZoneForm({ value, onClose, onChoose }: ZoneProps) {
  const [zone, setZone] = useState(value);
  const zones = useMemo(() => {
    const list = Intl.supportedValuesOf("timeZone");
    return list.includes(value) ? list : [value, ...list];
  }, [value]);
  function submit(event: FormEvent) {
    event.preventDefault();
    onClose();
    if (zone !== value) onChoose(zone);
  }
  return (
    <form onSubmit={submit}>
      <p className="app-dialog-soft">It decides when your study day begins. Your exam date stays the same.</p>
      <label htmlFor="account-zone" className="app-dialog-label">
        My time zone
      </label>
      <select id="account-zone" className="app-dialog-field" value={zone} onChange={(event) => setZone(event.target.value)}>
        {zones.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <div className="app-dialog-choices" data-pair="">
        <button type="button" className="app-dialog-button" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="app-dialog-button" data-mint="">
          Save
        </button>
      </div>
    </form>
  );
}

export const ZoneDialog = (props: ZoneProps) => (
  <AppDialog title="Time zone" isOpen={props.isOpen} onClose={props.onClose}>
    <ZoneForm {...props} />
  </AppDialog>
);
