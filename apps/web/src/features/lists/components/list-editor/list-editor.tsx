import { zodResolver } from "@hookform/resolvers/zod"
import * as stylex from "@stylexjs/stylex"
import { Form } from "@taiyomoe/ui/components/ui/form"
import { toastManager } from "@taiyomoe/ui/components/ui/toast"
import { breakpoints } from "@taiyomoe/ui/styles/tokens.stylex"
import { useNavigate } from "@tanstack/react-router"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { UnsavedChangesGuard } from "@/components/dialogs/unsaved-changes-guard"
import { InputField, TextareaField } from "@/components/fields/form-field"
import { type ListDetail, useCreateList, useUpdateList } from "@/features/lists/api/lists"
import { EditorBar } from "@/features/lists/components/list-editor/editor-bar"
import { listEditorStyles } from "@/features/lists/components/list-editor/list-editor-styles"
import { TitlesPanel } from "@/features/lists/components/list-editor/titles-panel"
import { VisibilityField } from "@/features/lists/components/list-editor/visibility-field"
import {
  type EditorTitle,
  type ListDetailsValues,
  listDetailsSchema,
} from "@/features/lists/lib/list-editor"
import { getErrorMessage } from "@/lib/errors"
import { m } from "@/paraglide/messages"

const styles = stylex.create({
  layout: {
    gap: "1.25rem",
    display: "flex",
    flexDirection: "column",
  },
  fields: {
    gap: "1.25rem",
    alignItems: "start",
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 1fr)",
      [breakpoints.md]: "repeat(2, minmax(0, 1fr))",
    },
  },
  wide: {
    gridColumn: { default: null, [breakpoints.md]: "1 / -1" },
  },
})

export function ListEditor({
  list,
  owned,
  canDelete,
}: {
  list: ListDetail | null
  /** Moderators and admins also edit the public lists of others. */
  owned: boolean
  canDelete: boolean
}) {
  const navigate = useNavigate()
  const create = useCreateList()
  const update = useUpdateList()
  const [initialItems] = useState<EditorTitle[]>(
    () =>
      list?.items.map((item) => ({
        mediaId: item.mediaId,
        title: item.title,
        coverUrl: item.coverUrl,
        type: item.type,
      })) ?? [],
  )
  const [items, setItems] = useState(initialItems)
  const form = useForm<ListDetailsValues>({
    resolver: zodResolver(listDetailsSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: {
      name: list?.name ?? "",
      description: list?.description ?? "",
      visibility: list?.visibility ?? "PRIVATE",
    },
  })
  const submitting = form.formState.isSubmitting
  const dirty =
    form.formState.isDirty ||
    items.length !== initialItems.length ||
    items.some((item, index) => item.mediaId !== initialItems[index]?.mediaId)
  const onSubmit = form.handleSubmit(async ({ name, description, visibility }) => {
    const values = {
      name,
      description: description === "" ? null : description,
      visibility,
      mediaIds: items.map((item) => item.mediaId),
    }
    const id =
      list === null
        ? (await create.mutateAsync(values)).id
        : (await update.mutateAsync({ id: list.id, ...values })).id

    toastManager.add({
      title: list === null ? m.list_editor_created() : m.list_editor_saved(),
      type: "success",
    })

    // Staff cannot open a list once it is private: they go back to the lists they moderate.
    if (!owned && visibility === "PRIVATE") {
      await navigate({ to: "/dashboard/lists", ignoreBlocker: true })

      return
    }

    await navigate({ to: "/lists/$listId", params: { listId: id }, ignoreBlocker: true })
  })

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        // A failed save is a toast, like a successful one. The bar's buttons are the only place
        // near the click, and the pill has no room for a message: in the details panel, the alert
        // pushed the whole editor, and the bar with it on a short list, down.
        void onSubmit(event).catch((error: unknown) => {
          toastManager.add({ title: getErrorMessage(error), type: "error" })
        })
      }}
      sx={styles.layout}
    >
      <section sx={listEditorStyles.panel}>
        <h2 sx={listEditorStyles.panelTitle}>{m.list_editor_details()}</h2>
        <div sx={styles.fields}>
          <InputField
            control={form.control}
            label={m.list_editor_name()}
            name="name"
            placeholder={m.list_editor_name_placeholder()}
          />
          <VisibilityField
            control={form.control}
            hints={
              owned
                ? undefined
                : {
                    PUBLIC: m.list_editor_visibility_public_hint_staff(),
                    PRIVATE: m.list_editor_visibility_private_hint_staff(),
                  }
            }
          />
          <div sx={styles.wide}>
            <TextareaField
              control={form.control}
              label={m.list_editor_description()}
              name="description"
              placeholder={m.list_editor_description_placeholder()}
              rows={2}
            />
          </div>
        </div>
      </section>
      <TitlesPanel disabled={submitting} items={items} onChange={setItems} />
      <EditorBar canDelete={canDelete} list={list} submitting={submitting} />
      <UnsavedChangesGuard dirty={dirty} />
    </Form>
  )
}
