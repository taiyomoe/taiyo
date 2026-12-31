// StyleX only compiles the `sx` props of files that import it.
// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@taiyomoe/ui/components/ui/combobox"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useDeferredValue, useState } from "react"
import { fieldEditorStyles } from "@/features/media-suggestions/components/field-editors/field-editor-styles"
import { staffSearchQueryOptions } from "@/features/staffs/api/staffs"
import { m } from "@/paraglide/messages"

type StaffOption = { id: string; name: string }

export function StaffPicker({ onPick }: { onPick: (staff: StaffOption) => void }) {
  const [input, setInput] = useState("")
  const query = useDeferredValue(input.trim())
  const { data, isFetching } = useQuery({
    ...staffSearchQueryOptions({ search: query, perPage: 10 }),
    enabled: query.length > 0,
    // The last matches stay listed while the next search runs, instead of the list collapsing to
    // "Searching" and growing back on every keystroke.
    placeholderData: keepPreviousData,
  })
  const options = query.length === 0 ? [] : (data ?? []).map(({ id, name }) => ({ id, name }))

  return (
    <div sx={fieldEditorStyles.addPicker}>
      <Combobox<StaffOption>
        filter={null}
        inputValue={input}
        isItemEqualToValue={(a, b) => a.id === b.id}
        itemToStringLabel={(item) => item.name}
        items={options}
        onInputValueChange={setInput}
        onValueChange={(next) => {
          if (next !== null) {
            onPick(next)
            setInput("")
          }
        }}
        value={null}
      >
        <ComboboxInput placeholder={m.media_edit_staff_search()} size="sm" />
        <ComboboxPopup>
          <ComboboxList>
            {(item: StaffOption) => (
              <ComboboxItem key={item.id} value={item}>
                {item.name}
              </ComboboxItem>
            )}
          </ComboboxList>
          <ComboboxEmpty>
            {isFetching ? m.upload_searching() : m.media_edit_staff_none()}
          </ComboboxEmpty>
        </ComboboxPopup>
      </Combobox>
    </div>
  )
}
