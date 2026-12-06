import { zodResolver } from "@hookform/resolvers/zod"
import * as stylex from "@stylexjs/stylex"
import { LockPassword, Mail } from "@taiyomoe/ui/components/icons"
import { Form } from "@taiyomoe/ui/components/ui/form"
import { Link, useHydrated } from "@tanstack/react-router"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { SunButton } from "@/components/buttons/sun-button"
import { ErrorAlert } from "@/components/feedback/error-alert"
import { CheckboxField, InputField, PasswordField } from "@/components/fields/form-field"
import { authFormStyles as sx } from "@/features/auth/components/auth-form-styles"
import { AuthHeading } from "@/features/auth/components/auth-heading"
import { AuthSocialButtons } from "@/features/auth/components/auth-social-buttons"
import { AuthSwitchLink } from "@/features/auth/components/auth-switch-link"
import { LastUsed } from "@/features/auth/components/last-used"
import { TwoFactorForm } from "@/features/auth/components/two-factor-form"
import { useAuthForm } from "@/features/auth/hooks/use-auth-form"
import { useLastLoginMethod } from "@/features/auth/hooks/use-last-login-method"
import { m } from "@/paraglide/messages"

const signInSchema = z.object({
  email: z.email(m.global_invalid_email()),
  password: z.string().min(1, m.auth_enter_password()),
  rememberMe: z.boolean(),
})

export const SignInForm = () => {
  const auth = useAuthForm()
  const lastUsed = useLastLoginMethod()
  const [twoFactor, setTwoFactor] = useState(false)
  const form = useForm({
    resolver: zodResolver(signInSchema),
    // Validated on submit, then again on every change. On blur, the field the user leaves by
    // pressing the submit button grew an error line between the press and the release, and the
    // button moved out from under the pointer, so the click never landed.
    mode: "onSubmit",
    defaultValues: { email: "", password: "", rememberMe: true },
    disabled: auth.disabled,
  })
  const isSubmitting = form.formState.isSubmitting
  // Before hydration the form has no submit handler: the browser would send it itself and put the
  // password in the address. A disabled submit button also blocks submitting with Enter.
  const hydrated = useHydrated()
  const isBusy = isSubmitting || auth.disabled
  const onSubmit = form.handleSubmit(async (values) => {
    const result = await auth.signIn(values)

    if (result.ok && result.twoFactor === true) {
      setTwoFactor(true)
    }
  })

  if (twoFactor) {
    return (
      <TwoFactorForm
        auth={auth}
        onBack={() => {
          auth.clearError()
          form.resetField("password")
          setTwoFactor(false)
        }}
      />
    )
  }

  return (
    <>
      <AuthHeading title={m.auth_sign_in_title()} subtitle={m.auth_sign_in_subtitle()} />
      <div sx={sx.stack}>
        <AuthSocialButtons
          label={m.auth_divider_sign_in()}
          pending={auth.socialPending}
          disabled={isBusy}
          onSelect={auth.onSocial}
        />
        <Form
          data-auth-fields
          sx={sx.fields}
          onSubmit={(event) => {
            void onSubmit(event)
          }}
          noValidate
        >
          <InputField
            name="email"
            control={form.control}
            label={m.global_email()}
            type="email"
            startIcon={<Mail />}
            size="lg"
            autoComplete="email"
            placeholder={m.auth_email_placeholder()}
          />
          <PasswordField
            startIcon={<LockPassword />}
            control={form.control}
            name="password"
            size="lg"
            autoComplete="current-password"
            placeholder="••••••••"
          />
          <div sx={sx.row}>
            <CheckboxField control={form.control} name="rememberMe" label={m.auth_remember_me()} />
            <Link
              from="/auth"
              search={({ redirect }) => ({ redirect })}
              to="/auth/forgot-password"
              {...stylex.props(sx.link, sx.linkNoWrap)}
            >
              {m.auth_forgot_password()}
            </Link>
          </div>
          <LastUsed active={lastUsed === "email"}>
            <SunButton
              block
              type="submit"
              sx={sx.submit}
              loading={isSubmitting}
              disabled={isBusy || !hydrated}
            >
              {m.auth_sign_in()}
            </SunButton>
          </LastUsed>
        </Form>
        {/* Under the form: above it, a failed request pushed the fields and the button just
            pressed down by the alert's height. The screen holds its room (see AuthScreen). */}
        <ErrorAlert message={auth.error} />
      </div>
      <AuthSwitchLink
        prompt={m.auth_footer_no_account()}
        label={m.auth_create_an_account()}
        to="/auth/sign-up"
      />
    </>
  )
}
