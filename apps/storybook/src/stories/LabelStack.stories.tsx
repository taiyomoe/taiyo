import * as stylex from "@stylexjs/stylex"
import { UserAdd, UserCheck } from "@taiyomoe/ui/components/icons"
import { Button } from "@taiyomoe/ui/components/ui/button"
import { LabelStack } from "@taiyomoe/ui/components/ui/label-stack"
import { useState } from "react"
import preview from "@/storybook/preview"

const styles = stylex.create({
  row: {
    gap: "0.5rem",
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
  },
})
const meta = preview.meta({
  title: "UI/LabelStack",
  component: LabelStack,
  parameters: { layout: "centered" },
})

function FollowToggle() {
  const [following, setFollowing] = useState(false)

  return (
    <div sx={styles.row}>
      <Button
        onClick={() => {
          setFollowing(!following)
        }}
        variant={following ? "outline" : "default"}
      >
        {following ? <UserCheck /> : <UserAdd />}
        <LabelStack
          current={following ? "following" : "follow"}
          labels={{ follow: "Follow", following: "Following" }}
        />
      </Button>
      <Button variant="secondary">Message</Button>
    </div>
  )
}

const STEPS = ["Next", "Verify", "Done"] as const

function StepButton() {
  const [step, setStep] = useState(0)

  return (
    <div sx={styles.row}>
      <Button
        onClick={() => {
          setStep((step + 1) % STEPS.length)
        }}
      >
        <LabelStack current={STEPS[step] ?? null} labels={STEPS} />
      </Button>
      <Button variant="ghost">Cancel</Button>
    </div>
  )
}

function LoadingButton() {
  const [loading, setLoading] = useState(false)

  return (
    <Button
      loading={loading}
      onClick={() => {
        setLoading(true)
        setTimeout(() => {
          setLoading(false)
        }, 1500)
      }}
    >
      Save changes
    </Button>
  )
}

/** The button keeps the width of "Following", so the button beside it never moves. */
export const Default = meta.story({
  render: () => <FollowToggle />,
})

/** An array of strings uses each string as its own key. */
export const Steps = meta.story({
  render: () => <StepButton />,
})

/** `Button`'s own `loading` state hides the label behind the spinner, so it keeps its width too. */
export const Loading = meta.story({
  render: () => <LoadingButton />,
})
