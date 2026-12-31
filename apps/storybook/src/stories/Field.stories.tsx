import * as stylex from "@stylexjs/stylex"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldMessage,
} from "@taiyomoe/ui/components/ui/field"
import { Input } from "@taiyomoe/ui/components/ui/input"
import { useState } from "react"
import preview from "@/storybook/preview"

const styles = stylex.create({
  anchor: {
    width: "18rem",
  },
})
const meta = preview.meta({
  title: "UI/Field",
  component: Field,
  parameters: { layout: "centered" },
  argTypes: {
    disabled: { control: "boolean" },
    invalid: { control: "boolean" },
    name: { control: "text" },
  },
  render: (args) => (
    <div sx={styles.anchor}>
      <Field {...args}>
        <FieldLabel>Email</FieldLabel>
        <FieldControl render={<Input placeholder="you@example.com" />} />
        <FieldDescription>We'll never share your email.</FieldDescription>
      </Field>
    </div>
  ),
})

export const Default = meta.story({})

export const Composition = meta.story({
  render: () => (
    <div sx={styles.anchor}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <FieldControl render={<Input placeholder="you@example.com" type="email" />} required />
        <FieldDescription>The address you use to sign in to your account.</FieldDescription>
        <FieldError match="valueMissing">An email is required.</FieldError>
        <FieldError match="typeMismatch">Please enter a valid email address.</FieldError>
      </Field>
    </div>
  ),
})

export const Disabled = meta.story({
  args: { disabled: true },
})

export const Invalid = meta.story({
  render: () => (
    <div sx={styles.anchor}>
      <Field invalid name="email">
        <FieldLabel>Email</FieldLabel>
        <FieldControl render={<Input defaultValue="not-an-email" type="email" />} />
        <FieldError match>Please enter a valid email address.</FieldError>
      </Field>
    </div>
  ),
})

function MessageExample() {
  const [value, setValue] = useState("")
  const tooShort = value !== "" && value.length < 8

  return (
    <div sx={styles.anchor}>
      <Field invalid={tooShort}>
        <FieldLabel>Password</FieldLabel>
        <FieldControl
          render={<Input placeholder="••••••••" type="password" />}
          onValueChange={setValue}
          value={value}
        />
        <FieldMessage
          description="At least 8 characters."
          error={tooShort ? "Too short: use at least 8 characters." : null}
        />
      </Field>
    </div>
  )
}

export const Message = meta.story({
  render: () => <MessageExample />,
})

export const WithDescription = meta.story({
  render: () => (
    <div sx={styles.anchor}>
      <Field>
        <FieldLabel>Username</FieldLabel>
        <FieldControl render={<Input placeholder="taiyo_user" />} />
        <FieldDescription>
          Letters, numbers and underscores only. Cannot be changed later.
        </FieldDescription>
      </Field>
    </div>
  ),
})
