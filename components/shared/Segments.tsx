import { useId } from "react";
import "./styles/segments.css";

type Props<T extends string | number> = { label: string; showLabel?: boolean; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void };

/** A few choices side by side, for when a dropdown would hide them. */
export function Segments<T extends string | number>({ label, showLabel, options, value, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="segments">
      <legend className={showLabel ? "muted small" : "unseen"}>{label}</legend>
      <div>{options.map((o) => (
        <label key={o.value}><input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} /><span>{o.label}</span></label>
      ))}</div>
    </fieldset>
  );
}
