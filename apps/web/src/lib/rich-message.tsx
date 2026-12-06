import type { ReactNode } from "react"
import { Fragment } from "react"

/**
 * Fills a message whose placeholders are rich. The message is rendered with each
 * placeholder kept as `{name}`, then split on them, so translations keep their word order.
 */
export const richMessage = (template: string, values: Record<string, ReactNode>) => {
  let offset = 0
  const nodes = new Map(Object.entries(values))

  return template
    .split(/(\{\w+\})/)
    .filter((part) => part !== "")
    .map((part) => {
      const key = /^\{(\w+)\}$/.exec(part)?.[1]
      const start = offset

      offset += part.length

      return <Fragment key={start}>{key === undefined ? part : nodes.get(key)}</Fragment>
    })
}
