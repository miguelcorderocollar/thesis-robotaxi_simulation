export function SliderField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="slider-field">
      <span className="field-label">
        <span>{label}</span>
        <em>{display}</em>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={display}
        aria-describedby="lower-assumption-help"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
