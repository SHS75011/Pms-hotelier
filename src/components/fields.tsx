// Champs de formulaire réutilisables (composants serveur, sans état).

type Common = { label: string; name: string; hint?: string; className?: string };

function Wrapper({ label, name, hint, className = "", children }: Common & { children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function TextField({
  label,
  name,
  hint,
  className,
  type = "text",
  defaultValue,
  suffix,
  ...input
}: Common & {
  type?: string;
  defaultValue?: string | number | null;
  suffix?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: string;
  placeholder?: string;
  inputMode?: "numeric" | "decimal" | "text";
}) {
  return (
    <Wrapper label={label} name={name} hint={hint} className={className}>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={type}
          defaultValue={defaultValue ?? ""}
          className={`input ${suffix ? "pr-12" : ""}`}
          {...input}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-stone-500">
            {suffix}
          </span>
        )}
      </div>
    </Wrapper>
  );
}

export function TextArea({
  defaultValue,
  rows = 3,
  ...rest
}: Common & { defaultValue?: string; rows?: number }) {
  return (
    <Wrapper {...rest}>
      <textarea id={rest.name} name={rest.name} rows={rows} defaultValue={defaultValue} className="input" />
    </Wrapper>
  );
}

export function SelectField({
  options,
  defaultValue,
  ...rest
}: Common & { options: { value: string; label: string }[]; defaultValue?: string }) {
  return (
    <Wrapper {...rest}>
      <select id={rest.name} name={rest.name} defaultValue={defaultValue} className="input">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

export function CheckboxField({
  label,
  name,
  defaultChecked,
  hint,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 accent-teal-700"
      />
      <span>
        <span className="block text-sm font-medium text-stone-800">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

export function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="card space-y-4">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-base font-semibold text-stone-900">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
