import { Field, FieldLabel, FieldMessage } from "@taiyomoe/ui/components/ui/field"
import { Input } from "@taiyomoe/ui/components/ui/input"
import { m } from "@/paraglide/messages"

export function ChapterLinkField({
  value,
  invalid,
  onChange,
}: {
  value: string
  invalid: boolean
  onChange: (value: string) => void
}) {
  const message = value.trim() === "" ? m.upload_warning_link_required() : m.upload_link_invalid()

  return (
    <Field invalid={invalid}>
      <FieldLabel>{m.upload_link()}</FieldLabel>
      <Input
        onChange={(event) => {
          onChange(event.target.value)
        }}
        placeholder="https://"
        type="url"
        value={value}
      />
      <FieldMessage error={invalid ? message : null} />
    </Field>
  )
}
