import type { Permissions } from "@taiyomoe/permissions"
import * as stylex from "@stylexjs/stylex"
import { GROUP_PERMISSIONS, type GroupPermission } from "@taiyomoe/db/constants"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@taiyomoe/ui/components/ui/field"
import { Input } from "@taiyomoe/ui/components/ui/input"
import { colors, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { ErrorStatus } from "@/components/feedback/error-alert"
import { PermissionChecklist } from "@/features/groups/components/permission-checklist"
import { api } from "@/lib/api"
import { ensureSuccess } from "@/lib/envelope"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  form: {
    padding: "1.5rem",
    borderColor: colors.border,
    borderRadius: radius.xxl,
    borderStyle: "solid",
    borderWidth: 1,
    gap: "1.25rem",
    backgroundColor: colors.card,
    display: "flex",
    flexDirection: "column",
  },
  formTitle: {
    margin: 0,
    fontSize: "1rem",
    fontWeight: 600,
  },
  formDescription: {
    margin: 0,
    color: colors.mutedForeground,
    fontSize: "0.875rem",
    marginTop: "0.25rem",
  },
  // The confirmation, or the request's error in its place, shares the row of the button, to its
  // left, so it pushes nothing down: on its own line above the button, it moved the button away
  // right after it was clicked. Baselines line them up, and a message that wraps grows the row
  // downward without moving the button.
  footer: {
    gap: "0.75rem",
    alignItems: "baseline",
    display: "flex",
    justifyContent: "flex-end",
  },
  status: {
    color: colors.mutedForeground,
    flexGrow: 1,
    fontSize: "0.875rem",
  },
})
const ERRORS = {
  USER_NOT_FOUND: m.invite_error_user_not_found,
  GROUP_MEMBER_EXISTS: m.invite_error_member_exists,
  GROUP_INVITATION_EXISTS: m.invite_error_invitation_exists,
}

export function InviteMemberForm({ groupId, can }: { groupId: string; can: Permissions }) {
  const queryClient = useQueryClient()
  const invite = useMutation({
    mutationFn: async (json: { username: string; permissions: GroupPermission[] }) =>
      ensureSuccess(await api.groups[":id"].invitations.$post({ param: { id: groupId }, json })),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["groups", groupId, "invitations"] }),
  })
  const [username, setUsername] = useState("")
  const [permissions, setPermissions] = useState<GroupPermission[]>([])
  const [sentTo, setSentTo] = useState<string | null>(null)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()

        const trimmed = username.trim()

        if (trimmed === "") {
          return
        }

        invite.mutate(
          { username: trimmed, permissions },
          {
            onSuccess: () => {
              setSentTo(trimmed)
              setUsername("")
              setPermissions([])
            },
          },
        )
      }}
      sx={styles.form}
    >
      <div>
        <h2 sx={styles.formTitle}>{m.invite_title()}</h2>
        <p sx={styles.formDescription}>{m.invite_description()}</p>
      </div>
      <Field>
        <FieldLabel>{m.invite_username()}</FieldLabel>
        <Input
          autoComplete="off"
          onChange={(event) => {
            setUsername(event.target.value)
            setSentTo(null)
          }}
          placeholder={m.invite_username_placeholder()}
          value={username}
        />
      </Field>
      <Field>
        <FieldLabel>{m.invite_permissions()}</FieldLabel>
        <PermissionChecklist
          canToggle={(permission) =>
            can("group.inviteMember", { groupId, permissions: [permission] })
          }
          checked={(permission) => permissions.includes(permission)}
          onToggle={(permission) => {
            setPermissions(
              GROUP_PERMISSIONS.filter((item) =>
                item === permission ? !permissions.includes(item) : permissions.includes(item),
              ),
            )
          }}
        />
        {GROUP_PERMISSIONS.every((permission) =>
          can("group.inviteMember", { groupId, permissions: [permission] }),
        ) ? null : (
          <FieldDescription>{m.group_permission_not_grantable()}</FieldDescription>
        )}
      </Field>
      <div sx={styles.footer}>
        <ErrorStatus
          error={invite.isError ? getErrorMessage(invite.error, ERRORS) : null}
          sx={styles.status}
        >
          {sentTo === null ? null : (
            <span role="status">{m.invite_sent({ username: sentTo })}</span>
          )}
        </ErrorStatus>
        <Button disabled={username.trim() === ""} loading={invite.isPending} type="submit">
          {m.invite_submit()}
        </Button>
      </div>
    </form>
  )
}
