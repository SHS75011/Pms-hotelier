"use client";

import { useActionState } from "react";

export type FormState = { error?: string; message?: string };
type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/** Formulaire relié à une action serveur, avec message d'erreur ou de succès. */
export function ActionForm({
  action,
  children,
  submitLabel = "Enregistrer",
  className = "",
}: {
  action: Action;
  children: React.ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={`space-y-5 ${className}`}>
      {children}
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
          {state.error}
        </p>
      )}
      {state.message && !state.error && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-200">
          {state.message}
        </p>
      )}
      <div className="flex justify-end">
        <button type="submit" disabled={pending} className="btn-primary w-full sm:w-auto">
          {pending ? "Enregistrement…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

/** Bouton de suppression avec demande de confirmation. */
export function DeleteButton({
  action,
  label = "Supprimer",
  confirmText,
}: {
  action: Action;
  label?: string;
  confirmText: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
      className="space-y-2"
    >
      <button type="submit" disabled={pending} className="btn-danger w-full sm:w-auto">
        {pending ? "Suppression…" : label}
      </button>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
