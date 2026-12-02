# TanStack Form

Forms with TanStack Form, validated with the project's validation library, submitted through the kind's mutation
hook. Checked 2026-12-02 against `@tanstack/react-form` 1.33 (2.0 is in alpha); check the installed major before
writing code.

Docs: <https://tanstack.com/form/latest/docs/framework/react/quick-start> ·
[Form composition](https://tanstack.com/form/latest/docs/framework/react/guides/form-composition) ·
[Validation](https://tanstack.com/form/latest/docs/framework/react/guides/validation)

## Setup

1. `pnpm add @tanstack/react-form` in the web app (or in `layout.packages.ui` when shared field components live
   there, with the version in the pnpm catalog).
2. One app form hook for the whole app, built with `createFormHookContexts()` and `createFormHook()`:

   | File | Holds |
   |---|---|
   | `src/components/form/form-context.ts` | `fieldContext`, `formContext`, `useFieldContext`, `useFormContext` from `createFormHookContexts()` |
   | `src/components/form/fields/*.tsx` | Field components (`TextField`, `SelectField`, `CheckboxField`, …) reading `useFieldContext<T>()`; label, control, error text and `aria-invalid` / `aria-describedby` wired once |
   | `src/components/form/submit-button.tsx` | Form component reading `useFormContext()`: disabled while submitting or invalid, pending state |
   | `src/components/form/form-error.tsx` | Form-level error (the `form` part of the error map) |
   | `src/components/form/index.ts` | `export const { useAppForm, withForm, withFieldGroup } = createFormHook({ fieldComponents, formComponents, fieldContext, formContext })` |

   With the registry UI approach, the field components wrap the registry's inputs; with bespoke UI, plain elements.
3. Every form uses `useAppForm`. Large forms split into pieces with `withForm`; repeated field groups (address,
   password + confirm) use `withFieldGroup`. `useForm` + `form.Field` only for a one-off that the app form hook can't
   express, with a comment saying why.

## Validation

- TanStack Form accepts Standard Schema validators directly (Zod, Valibot, ArkType, Effect Schema with its Standard
  Schema wrapper). Use the project's one validation library; no adapter packages.
- Reuse the input schema from `src/server/<kind>.schemas.ts` (or the API package) so the form and the server check the
  same bounds. Form-only rules (confirm password) extend it.
- Form-level `validators: { onChange: schema }` (or `onBlur` for long forms); field-level validators only for checks
  that belong to one field, such as an async "is this name free" check with `onChangeAsyncDebounceMs`.
- The values passed to `onSubmit` are the schema's input type, not its output. If the schema transforms values, parse
  inside `onSubmit` (`schema.parse(value)`) before sending.
- Show a field's errors after it is touched or after a submit attempt, not while the person is still typing the first
  time.

## Submit

```tsx
const { update } = use<Kind>Mutations() // meta: { errors: 'inline' } on this mutation
const form = useAppForm({
  defaultValues: toFormValues(record),
  validators: { onChange: update<Kind>Schema },
  onSubmit: async ({ value, formApi }) => {
    try {
      const saved = await update.mutateAsync(value)
      formApi.reset(toFormValues(saved)) // or navigate away
    } catch (error) {
      formApi.setErrorMap({ onSubmit: toFormErrors(error) })
    }
  },
})
```

- Submit through the kind's mutation hook with `mutateAsync` in `try`/`catch`. The mutation's cache writes and
  invalidation happen as usual.
- The mutation used by a form sets `meta: { errors: 'inline' }` so the global toast stays quiet; the form shows the
  error. Never both.
- **Server errors into fields**: the server returns field problems on the app error (for example `data.fields`:
  `{ title: 'Already used' }`, keyed by field name, nested names like `'items[0].name'`). `toFormErrors(error)` maps
  it to `{ form?: string, fields?: Record<string, string> }`; `formApi.setErrorMap({ onSubmit: … })` puts each
  message on its field and the rest on the form. Anything else becomes the form error via `messageOf(error,
  fallback)`. Write `toFormErrors` once in `src/components/form/`.
- Default values come from the record read with `staleTime: 0` in the loader (see the loaders table), copied once.
  Key the form component by the record's id and version so a newer record resets it.
- Disable the submit button while `isSubmitting`; keep the form editable on error with the values intact.
- Prevent the native submit (`e.preventDefault()`) and call `form.handleSubmit()`.

## Server-validated forms without JavaScript

`@tanstack/react-form-start` (Start) and `@tanstack/react-form-nextjs` add `createServerValidate`, `formOptions` and
`mergeForm` for forms that post before hydration. Use them only when progressive enhancement is a requirement; the
mutation-hook flow above is the default.

## Never

- A second form library or hand-rolled `useState` forms next to TanStack Form.
- A form that calls a server function or `fetch` directly instead of the mutation hook.
- Validation rules written twice (form and server) when the schema can be shared.
- Showing a raw server error message that isn't meant for people.
