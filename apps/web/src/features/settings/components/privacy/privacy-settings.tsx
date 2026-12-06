// oxlint-disable-next-line no-unused-vars
import * as stylex from "@stylexjs/stylex"
import { SettingSwitch } from "@/features/reader/components/sheet/setting-controls"
import { DataExportSection } from "@/features/settings/components/privacy/data-export-section"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { settingsStyles } from "@/features/settings/components/settings-styles"
import { useSettings, useUpdateSettings } from "@/lib/settings"
import { m } from "@/paraglide/messages"

export function PrivacySettings() {
  const updateSettings = useUpdateSettings()
  const { showLibrary, showFollowing } = useSettings()

  return (
    <div sx={settingsStyles.stack}>
      <SettingsSection
        description={m.user_settings_privacy_description()}
        title={m.user_settings_privacy_title()}
      >
        <div sx={settingsStyles.form}>
          <SettingSwitch
            checked={showLibrary}
            hint={m.user_settings_show_library_hint()}
            label={m.user_settings_show_library()}
            onChange={(checked) => {
              updateSettings.mutate({ showLibrary: checked })
            }}
          />
          <SettingSwitch
            checked={showFollowing}
            hint={m.user_settings_show_following_hint()}
            label={m.user_settings_show_following()}
            onChange={(checked) => {
              updateSettings.mutate({ showFollowing: checked })
            }}
          />
        </div>
      </SettingsSection>
      <DataExportSection />
    </div>
  )
}
