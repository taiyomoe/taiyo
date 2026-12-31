import * as stylex from "@stylexjs/stylex"
import { Image as ImageIcon } from "@taiyomoe/ui/components/icons"
import { Skeleton } from "@taiyomoe/ui/components/ui/skeleton"
import { Spinner } from "@taiyomoe/ui/components/ui/spinner"
import { breakpoints, colors, media, motion, radius } from "@taiyomoe/ui/styles/tokens.stylex"
import { useHotkeys } from "@tanstack/react-hotkeys"
import { useCallback, useEffect, useRef } from "react"
import {
  AVATAR_OVER_BANNER,
  type ImageEditorKind,
} from "@/features/users/components/image-editor/crop-math"
import {
  type ImageEditor,
  useEditorValue,
} from "@/features/users/components/image-editor/use-image-editor"
import { useStageGestures } from "@/features/users/components/image-editor/use-stage-gestures"
import { m } from "@/paraglide/messages"

const KEY_PAN = 10
const KEY_PAN_FAST = 50
const PAN_KEYS = [
  ["ArrowLeft", -1, 0],
  ["ArrowRight", 1, 0],
  ["ArrowUp", 0, -1],
  ["ArrowDown", 0, 1],
] as const
const styles = stylex.create({
  stage: {
    borderRadius: radius.xl,
    overflow: "hidden",
    backgroundColor: media.background,
    backgroundImage: `conic-gradient(${media.fill} 25%, transparent 0 50%, ${media.fill} 0 75%, transparent 0)`,
    backgroundSize: "18px 18px",
    cursor: { "[data-dragging]": "grabbing", default: "grab" },
    isolation: "isolate",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    position: "relative",
    touchAction: "none",
    userSelect: "none",
    width: "100%",
  },
  avatar: {
    // `svh`, not `dvh`: the stage keeps its size while the browser toolbar shows and hides, so the
    // crop doesn't rescale under the finger.
    height: { default: "min(calc(100vw - 2rem), 18rem, 44svh)", [breakpoints.sm]: "24rem" },
  },
  banner: {
    height: { default: "12rem", [breakpoints.sm]: "18rem" },
  },
  image: {
    pointerEvents: "none",
    position: "absolute",
    transformOrigin: "0 0",
    userSelect: "none",
    left: 0,
    maxHeight: "none",
    maxWidth: "none",
    top: 0,
  },
  hidden: {
    visibility: "hidden",
  },
  // The frame draws the lighter dimming a drag shows, and `dim` adds the rest on top at rest. A
  // 9999px shadow repaints the whole stage on every frame of a box-shadow transition, while
  // fading `dim` only composites a layer that is painted once.
  frame: {
    boxShadow: `0 0 0 1.5px ${media.foreground}, 0 0 0 4px color-mix(in srgb, ${colors.shadow} 18%, transparent), 0 0 0 9999px color-mix(in srgb, ${media.scrim} 68%, transparent)`,
    pointerEvents: "none",
    position: "absolute",
    transform: "translate(-50%, -50%)",
    left: "50%",
    top: "50%",
  },
  frameSize: (width: number, height: number) => ({ height, width }),
  // Starts outside the 4px ring so it never darkens it. 52% of the scrim over the frame's 68%
  // adds back up to the full scrim.
  dim: {
    inset: -4,
    boxShadow: `0 0 0 9999px color-mix(in srgb, ${media.scrim} 52%, transparent)`,
    opacity: 1,
    position: "absolute",
    transitionDuration: motion.enter,
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
  },
  dimRound: {
    borderRadius: "50%",
  },
  dimRounded: {
    borderRadius: `calc(${radius.md} + 4px)`,
  },
  dimHidden: {
    opacity: 0,
  },
  round: {
    borderRadius: "50%",
  },
  rounded: {
    borderRadius: radius.md,
  },
  grid: {
    inset: 0,
    borderRadius: "inherit",
    overflow: "hidden",
    opacity: 0,
    position: "absolute",
    // Opacity only, so it stays under reduced motion too: it moves nothing.
    transitionDuration: motion.enter,
    transitionProperty: "opacity",
    transitionTimingFunction: motion.easeOut,
  },
  gridVisible: {
    opacity: 1,
  },
  line: {
    backgroundColor: media.subtleForeground,
    boxShadow: `0 0 2px color-mix(in srgb, ${colors.shadow} 45%, transparent)`,
    position: "absolute",
  },
  vertical: {
    bottom: 0,
    top: 0,
    width: 1,
  },
  horizontal: {
    height: 1,
    left: 0,
    right: 0,
  },
  firstThird: {
    left: "33.333%",
  },
  secondThird: {
    left: "66.667%",
  },
  firstRow: {
    top: "33.333%",
  },
  secondRow: {
    top: "66.667%",
  },
  avatarHint: {
    borderColor: media.mutedForeground,
    borderRadius: "50%",
    borderStyle: "dashed",
    borderWidth: 1.5,
    backgroundColor: media.fillHover,
    position: "absolute",
  },
  avatarHintBox: (size: number, left: number, bottom: number) => ({
    bottom,
    height: size,
    left,
    width: size,
  }),
  loading: {
    inset: 0,
    alignItems: "center",
    color: media.mutedForeground,
    display: "flex",
    justifyContent: "center",
    position: "absolute",
  },
  // A file that can't be edited says why where the image would be, so nothing above or below the
  // stage moves when the decoding fails.
  failed: {
    padding: "1.5rem",
    gap: "0.75rem",
    flexDirection: "column",
    fontSize: "0.875rem",
    lineHeight: 1.4,
    overflowWrap: "anywhere",
    textAlign: "center",
    textWrap: "balance",
  },
  skeleton: {
    inset: 0,
    borderRadius: 0,
    position: "absolute",
  },
  drop: {
    inset: 0,
    borderColor: colors.ring,
    borderRadius: "inherit",
    borderStyle: "dashed",
    borderWidth: 2,
    alignItems: "center",
    backgroundColor: media.scrimStrong,
    color: media.foreground,
    display: "flex",
    fontWeight: 500,
    justifyContent: "center",
    pointerEvents: "none",
    position: "absolute",
  },
})

/**
 * The viewport the user drags in. The crop frame is fixed in its centre and
 * everything outside it is dimmed; the image moves underneath.
 */
export function ImageEditorStage({
  editor,
  kind,
  src,
  dropActive,
  error,
}: {
  editor: ImageEditor
  kind: ImageEditorKind
  src: string | null
  dropActive: boolean
  /** Why the file can't be edited, shown in place of the image. */
  error: string | null
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const ready = useEditorValue(editor, "ready")
  const dragging = useEditorValue(editor, "dragging")
  const showGrid = useEditorValue(editor, "showGrid")
  const frameWidth = useEditorValue(editor, "frameWidth")
  const frameHeight = useEditorValue(editor, "frameHeight")
  const visible = ready && src !== null
  const attachImage = useCallback(
    (element: HTMLImageElement | null) => {
      editor.attachImage(element)
    },
    [editor],
  )

  useStageGestures(editor, stageRef)
  // Nothing a shortcut does animates: pressed again and again, it would lag behind the keys.
  useHotkeys(
    [
      ...PAN_KEYS.flatMap(([key, x, y]) => [
        {
          hotkey: key,
          callback: () => {
            editor.panBy(x * KEY_PAN, y * KEY_PAN)
          },
          options: { meta: { name: "Move the image" } },
        },
        {
          hotkey: `Shift+${key}` as const,
          callback: () => {
            editor.panBy(x * KEY_PAN_FAST, y * KEY_PAN_FAST)
          },
          options: { meta: { name: "Move the image faster" } },
        },
      ]),
      ...(["+", "="] as const).map((hotkey) => ({
        hotkey,
        callback: () => {
          editor.stepZoom(1, false)
        },
        options: { meta: { name: "Zoom in" } },
      })),
      ...(["-", "_"] as const).map((hotkey) => ({
        hotkey,
        callback: () => {
          editor.stepZoom(-1, false)
        },
        options: { meta: { name: "Zoom out" } },
      })),
      {
        hotkey: "R",
        callback: () => {
          editor.rotate(1, false)
        },
        options: { meta: { name: "Rotate clockwise" } },
      },
      {
        hotkey: "Shift+R",
        callback: () => {
          editor.rotate(-1, false)
        },
        options: { meta: { name: "Rotate counterclockwise" } },
      },
      {
        hotkey: "H",
        callback: () => {
          editor.flip("x", false)
        },
        options: { requireReset: true, meta: { name: "Flip horizontally" } },
      },
      {
        hotkey: "V",
        callback: () => {
          editor.flip("y", false)
        },
        options: { requireReset: true, meta: { name: "Flip vertically" } },
      },
      {
        hotkey: "G",
        callback: () => {
          editor.toggleGrid()
        },
        options: { requireReset: true, meta: { name: "Toggle the grid" } },
      },
      {
        hotkey: "0",
        callback: () => {
          editor.reset(false)
        },
        options: { meta: { name: "Reset" } },
      },
    ],
    { target: stageRef, capture: true },
  )

  useEffect(() => {
    const element = stageRef.current

    if (element === null) {
      return undefined
    }

    const observer = new ResizeObserver(([entry]) => {
      if (entry !== undefined) {
        editor.setViewport({ width: entry.contentRect.width, height: entry.contentRect.height })
      }
    })

    observer.observe(element)

    return () => {
      observer.disconnect()
    }
  }, [editor])

  return (
    <div
      aria-label={m.image_editor_stage_label()}
      data-dragging={dragging ? "" : undefined}
      ref={stageRef}
      role="application"
      sx={[styles.stage, kind === "avatar" ? styles.avatar : styles.banner]}
      tabIndex={0}
    >
      {src === null ? null : (
        <img
          alt=""
          draggable={false}
          ref={attachImage}
          src={src}
          sx={[styles.image, !visible && styles.hidden]}
        />
      )}
      {visible ? (
        <div
          sx={[
            styles.frame,
            styles.frameSize(frameWidth, frameHeight),
            kind === "avatar" ? styles.round : styles.rounded,
          ]}
        >
          <div
            sx={[
              styles.dim,
              kind === "avatar" ? styles.dimRound : styles.dimRounded,
              dragging && styles.dimHidden,
            ]}
          />
          <div sx={[styles.grid, (dragging || showGrid) && styles.gridVisible]}>
            <span sx={[styles.line, styles.vertical, styles.firstThird]} />
            <span sx={[styles.line, styles.vertical, styles.secondThird]} />
            <span sx={[styles.line, styles.horizontal, styles.firstRow]} />
            <span sx={[styles.line, styles.horizontal, styles.secondRow]} />
          </div>
          {kind === "banner" ? (
            <div
              sx={[
                styles.avatarHint,
                styles.avatarHintBox(
                  frameHeight * AVATAR_OVER_BANNER.diameter,
                  frameHeight * AVATAR_OVER_BANNER.inset,
                  frameHeight * (AVATAR_OVER_BANNER.overlap - AVATAR_OVER_BANNER.diameter),
                ),
              ]}
            />
          ) : null}
        </div>
      ) : null}
      {!visible && error !== null ? (
        <div role="alert" sx={[styles.loading, styles.failed]}>
          <ImageIcon size={32} />
          {error}
        </div>
      ) : null}
      {!visible && error === null ? (
        <>
          <Skeleton sx={styles.skeleton} />
          <div sx={styles.loading}>
            <Spinner aria-label={m.image_editor_loading()} size={22} />
          </div>
        </>
      ) : null}
      {dropActive ? <div sx={styles.drop}>{m.image_editor_drop()}</div> : null}
    </div>
  )
}
