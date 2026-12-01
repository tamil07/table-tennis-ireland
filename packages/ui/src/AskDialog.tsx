import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { PropsWithChildren } from "react";

export type AskField = {
  key: string;
  label: string;
  initial?: string;
  multiline?: boolean;
  required?: boolean;
  type?: "text" | "number";
};

export type AskOptions = {
  title: string;
  message?: string;
  fields?: AskField[];
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type PendingAsk = AskOptions & {
  opener: HTMLElement | null;
  resolve: (values: Record<string, string> | null) => void;
};

type AskContextValue = {
  ask: (options: AskOptions) => Promise<Record<string, string> | null>;
  confirmAction: (
    options: Omit<AskOptions, "fields"> & { message: string },
  ) => Promise<boolean>;
};

const AskContext = createContext<AskContextValue | null>(null);

export function AskProvider({ children }: PropsWithChildren) {
  const [pending, setPending] = useState<PendingAsk | null>(null);

  const ask = (options: AskOptions) =>
    new Promise<Record<string, string> | null>((resolve) => {
      setPending({
        ...options,
        opener:
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null,
        resolve,
      });
    });
  const confirmAction: AskContextValue["confirmAction"] = async (options) =>
    (await ask(options)) !== null;

  return (
    <AskContext.Provider value={{ ask, confirmAction }}>
      {children}
      <AskDialog
        pending={pending}
        finish={(values) => {
          const current = pending;
          setPending(null);
          current?.resolve(values);
          requestAnimationFrame(() => current?.opener?.focus());
        }}
      />
    </AskContext.Provider>
  );
}

export function useAsk() {
  const value = useContext(AskContext);
  if (!value) throw new Error("useAsk must be used inside AskProvider.");
  return value;
}

function AskDialog({
  pending,
  finish,
}: {
  pending: PendingAsk | null;
  finish: (values: Record<string, string> | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const firstField = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const titleId = useId();
  const fieldId = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!pending || !dialog.current) return;
    setValues(
      Object.fromEntries(
        (pending.fields ?? []).map((field) => [
          field.key,
          field.initial ?? "",
        ]),
      ),
    );
    setErrors({});
    if (!dialog.current.open) dialog.current.showModal();
    requestAnimationFrame(() =>
      pending.fields?.length
        ? firstField.current?.focus()
        : cancelButton.current?.focus(),
    );
  }, [pending]);

  const close = (result: Record<string, string> | null) => {
    if (dialog.current?.open) dialog.current.close();
    finish(result);
  };

  return (
    <dialog
      ref={dialog}
      className="ask-dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close(null);
      }}
    >
      {pending && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const nextErrors = Object.fromEntries(
              (pending.fields ?? [])
                .filter(
                  (field) => field.required && !values[field.key]?.trim(),
                )
                .map((field) => [field.key, `${field.label} is required.`]),
            );
            setErrors(nextErrors);
            if (Object.keys(nextErrors).length === 0) close(values);
          }}
        >
          <h2 id={titleId}>{pending.title}</h2>
          {pending.message && <p>{pending.message}</p>}
          {(pending.fields ?? []).map((field, index) => {
            const id = `${fieldId}-${field.key}`;
            const errorId = `${id}-error`;
            const inputProps = {
              id,
              name: field.key,
              value: values[field.key] ?? "",
              required: field.required,
              "aria-describedby": errors[field.key] ? errorId : undefined,
              "aria-invalid": errors[field.key] ? true : undefined,
              onChange: (
                event: React.ChangeEvent<
                  HTMLInputElement | HTMLTextAreaElement
                >,
              ) => {
                setValues((current) => ({
                  ...current,
                  [field.key]: event.target.value,
                }));
                setErrors((current) => ({ ...current, [field.key]: "" }));
              },
            };
            return (
              <label key={field.key} htmlFor={id}>
                {field.label}
                {field.required ? " (required)" : ""}
                {field.multiline ? (
                  <textarea
                    {...inputProps}
                    ref={
                      index === 0
                        ? (element) => {
                            firstField.current = element;
                          }
                        : undefined
                    }
                  />
                ) : (
                  <input
                    {...inputProps}
                    ref={
                      index === 0
                        ? (element) => {
                            firstField.current = element;
                          }
                        : undefined
                    }
                    type={field.type ?? "text"}
                  />
                )}
                {errors[field.key] && (
                  <span id={errorId} role="alert">
                    {errors[field.key]}
                  </span>
                )}
              </label>
            );
          })}
          <div className="ask-dialog__actions">
            <button
              ref={cancelButton}
              type="button"
              onClick={() => close(null)}
            >
              {pending.cancelLabel ?? "Go back"}
            </button>
            <button
              type="submit"
              className={
                pending.destructive
                  ? "ask-dialog__confirm ask-dialog__confirm--destructive"
                  : "ask-dialog__confirm"
              }
            >
              {pending.confirmLabel}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
