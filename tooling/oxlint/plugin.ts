import type { RuleTester } from "oxlint/plugins-dev"

type Rule = Parameters<RuleTester["run"]>[1]

const FIRST_PARTY_SOURCE = /^(?:\.|@\/|@taiyomoe\/)/
const noSxOnThirdParty: Rule = {
  meta: {
    type: "problem",
    messages: {
      thirdParty:
        "`{{component}}` from {{source}} drops `sx`: StyleX only compiles it on intrinsic elements. Spread `stylex.props(...)` instead.",
    },
  },
  create(context) {
    const thirdParty = new Map<string, string>()

    return {
      ImportDeclaration(node) {
        if (FIRST_PARTY_SOURCE.test(node.source.value)) {
          return
        }

        for (const specifier of node.specifiers) {
          thirdParty.set(specifier.local.name, node.source.value)
        }
      },
      JSXAttribute(node) {
        const element = node.parent

        if (
          node.name.type !== "JSXIdentifier" ||
          node.name.name !== "sx" ||
          element.type !== "JSXOpeningElement"
        ) {
          return
        }

        let root = element.name

        while (root.type === "JSXMemberExpression") {
          root = root.object
        }

        if (root.type !== "JSXIdentifier") {
          return
        }

        const source = thirdParty.get(root.name)

        if (source !== undefined) {
          context.report({
            node,
            messageId: "thirdParty",
            data: { component: context.sourceCode.getText(element.name), source },
          })
        }
      },
    }
  },
}
const sxRequiresStylexImport: Rule = {
  meta: {
    type: "problem",
    messages: {
      missingImport:
        "`sx` on <{{element}}> is left uncompiled: StyleX only compiles files that import `@stylexjs/stylex`. Import it, even if unused.",
    },
  },
  create(context) {
    let importsStylex = false

    return {
      ImportDeclaration(node) {
        if (node.source.value === "@stylexjs/stylex") {
          importsStylex = true
        }
      },
      JSXAttribute(node) {
        const element = node.parent

        if (
          importsStylex ||
          node.name.type !== "JSXIdentifier" ||
          node.name.name !== "sx" ||
          element.type !== "JSXOpeningElement" ||
          element.name.type !== "JSXIdentifier" ||
          !/^[a-z]/.test(element.name.name)
        ) {
          return
        }

        context.report({ node, messageId: "missingImport", data: { element: element.name.name } })
      },
    }
  },
}
const INLINE_QUERY = /^@(?:media|container)\b/
const noInlineQueries: Rule = {
  meta: {
    type: "problem",
    messages: {
      inlineQuery:
        "`{{query}}` is an inline query: use `breakpoints`, `containers` or `consts` from @taiyomoe/ui/styles/tokens.stylex, or a `defineConsts` in a `*.stylex.ts` file.",
    },
  },
  create(context) {
    if (context.filename.endsWith(".stylex.ts")) {
      return {}
    }

    return {
      Literal(node) {
        if (typeof node.value === "string" && INLINE_QUERY.test(node.value)) {
          context.report({ node, messageId: "inlineQuery", data: { query: node.value } })
        }
      },
      TemplateLiteral(node) {
        const head = node.quasis[0]?.value.cooked ?? ""

        if (INLINE_QUERY.test(head)) {
          context.report({ node, messageId: "inlineQuery", data: { query: head } })
        }
      },
    }
  },
}
const RAW_COLOR =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i
const NAMED_COLOR = /^(?:white|black|red|green|blue|yellow|orange|purple|pink|gray|grey|gold)$/i
const STYLE_ATTRIBUTE = /^(?:style|fill|stroke|color|stopColor|floodColor|lightingColor)$/
const MASK_PROPERTY = /^(?:mask|WebkitMask)/
const PALETTE_SOURCE = /(?:^|\/)palette\.stylex$/

type Visitor = ReturnType<NonNullable<Rule["create"]>>
type Node =
  | Parameters<NonNullable<Visitor["Literal"]>>[0]
  | Parameters<NonNullable<Visitor["TemplateLiteral"]>>[0]

function styleContext(node: Node) {
  let inStyle = false

  for (
    let current: Node["parent"] | null = node.parent;
    current !== null;
    current = current.parent
  ) {
    if (current.type === "Property") {
      if (
        (current.key.type === "Identifier" && MASK_PROPERTY.test(current.key.name)) ||
        (current.key.type === "Literal" && MASK_PROPERTY.test(String(current.key.value)))
      ) {
        return "mask"
      }
    } else if (
      (current.type === "JSXAttribute" &&
        current.name.type === "JSXIdentifier" &&
        STYLE_ATTRIBUTE.test(current.name.name)) ||
      (current.type === "CallExpression" &&
        current.callee.type === "MemberExpression" &&
        current.callee.object.type === "Identifier" &&
        current.callee.object.name === "stylex")
    ) {
      inStyle = true
    }
  }

  return inStyle ? "style" : "other"
}

const noRawColors: Rule = {
  meta: {
    type: "problem",
    messages: {
      rawColor:
        "`{{value}}` is a raw color: use a semantic token (`colors`, `shadows`, `media` from @taiyomoe/ui/styles/tokens.stylex), or name it as a primitive in a `*.stylex.ts` file.",
      paletteImport:
        "Primitives from palette.stylex are only for the token files: use the semantic token that names this role instead.",
    },
  },
  create(context) {
    const filename = context.filename.replaceAll("\\", "/")
    const isTokenFile = filename.includes("/packages/ui/src/styles/")

    if (filename.endsWith(".stylex.ts") || filename.endsWith("/styles/themes.ts")) {
      return {}
    }

    function check(node: Node, value: string) {
      const where = styleContext(node)

      if (where === "mask") {
        return
      }

      if (RAW_COLOR.test(value) || (where === "style" && NAMED_COLOR.test(value))) {
        const shown = value.length > 60 ? `${value.slice(0, 57)}...` : value

        context.report({ node, messageId: "rawColor", data: { value: shown } })
      }
    }

    return {
      ImportDeclaration(node) {
        if (!isTokenFile && PALETTE_SOURCE.test(node.source.value)) {
          context.report({ node, messageId: "paletteImport" })
        }
      },
      Literal(node) {
        if (typeof node.value === "string" && node.parent.type !== "ImportDeclaration") {
          check(node, node.value)
        }
      },
      TemplateLiteral(node) {
        check(node, node.quasis.map((quasi) => quasi.value.cooked ?? "").join("…"))
      },
    }
  },
}
const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"])
const requireAuditedRoute: Rule = {
  meta: {
    type: "problem",
    messages: {
      unaudited:
        "`.{{method}}()` routes change state, so they must pass `audited(...)` to land in the audit log.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node

        if (
          callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier" ||
          !MUTATING_METHODS.has(callee.property.name) ||
          callee.object.type !== "NewExpression" ||
          callee.object.callee.type !== "Identifier" ||
          callee.object.callee.name !== "Hono"
        ) {
          return
        }

        const isAudited = node.arguments.some(
          (argument) =>
            argument.type === "CallExpression" &&
            argument.callee.type === "Identifier" &&
            argument.callee.name === "audited",
        )

        if (!isAudited) {
          context.report({
            node: callee.property,
            messageId: "unaudited",
            data: { method: callee.property.name },
          })
        }
      },
    }
  },
}
const noInstanceofApiError: Rule = {
  meta: {
    type: "problem",
    messages: {
      instanceof:
        "An error serialised from SSR loses its prototype, so `instanceof ApiError` is false exactly when it matters. Use `getApiErrorCode(error)` from @/lib/envelope.",
    },
  },
  create(context) {
    return {
      BinaryExpression(node) {
        if (
          node.operator === "instanceof" &&
          node.right.type === "Identifier" &&
          node.right.name === "ApiError"
        ) {
          context.report({ node, messageId: "instanceof" })
        }
      },
    }
  },
}
const noRawJsonResponse: Rule = {
  meta: {
    type: "problem",
    messages: {
      rawJson:
        "Return `c.ok(...)` or `c.fail(...)`: their `TypedResponse` and envelope are what type the web app's Hono RPC client.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node

        if (
          callee.type === "MemberExpression" &&
          callee.object.type === "Identifier" &&
          callee.object.name === "c" &&
          callee.property.type === "Identifier" &&
          callee.property.name === "json"
        ) {
          context.report({ node: callee.property, messageId: "rawJson" })
        }
      },
    }
  },
}

type GatedTable = {
  table: string
  methods: string[]
  allow: string[]
  message: string
}

const QUERY_METHODS = new Set(["insertInto", "updateTable", "deleteFrom"])
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string")
const isGatedTable = (value: unknown): value is GatedTable =>
  typeof value === "object" &&
  value !== null &&
  "table" in value &&
  typeof value.table === "string" &&
  "methods" in value &&
  isStringArray(value.methods) &&
  "allow" in value &&
  isStringArray(value.allow) &&
  "message" in value &&
  typeof value.message === "string"
const gatedWrites: Rule = {
  meta: {
    type: "problem",
    messages: { gated: '`{{method}}("{{table}}")` here bypasses its gate. {{message}}' },
    schema: [
      {
        type: "array",
        items: {
          type: "object",
          properties: {
            table: { type: "string" },
            methods: { type: "array", items: { type: "string" } },
            allow: { type: "array", items: { type: "string" } },
            message: { type: "string" },
          },
          required: ["table", "methods", "allow", "message"],
        },
      },
    ],
  },
  create(context) {
    const filename = context.filename.replaceAll("\\", "/")
    const [gates] = context.options
    const active = (Array.isArray(gates) ? gates : [])
      .filter(isGatedTable)
      .filter((gate) => !gate.allow.some((path) => filename.includes(path)))

    if (active.length === 0) {
      return {}
    }

    return {
      CallExpression(node) {
        const { callee } = node
        const table = node.arguments.at(0)

        if (
          callee.type !== "MemberExpression" ||
          callee.property.type !== "Identifier" ||
          !QUERY_METHODS.has(callee.property.name) ||
          table?.type !== "Literal" ||
          typeof table.value !== "string"
        ) {
          return
        }

        const method = callee.property.name
        const tableName = table.value
        const gate = active.find(
          (candidate) => candidate.table === tableName && candidate.methods.includes(method),
        )

        if (gate !== undefined) {
          context.report({
            node: callee.property,
            messageId: "gated",
            data: { method, table: tableName, message: gate.message },
          })
        }
      },
    }
  },
}

export default {
  meta: { name: "taiyo" },
  rules: {
    "no-sx-on-third-party": noSxOnThirdParty,
    "sx-requires-stylex-import": sxRequiresStylexImport,
    "no-inline-queries": noInlineQueries,
    "no-raw-colors": noRawColors,
    "require-audited-route": requireAuditedRoute,
    "no-instanceof-api-error": noInstanceofApiError,
    "no-raw-json-response": noRawJsonResponse,
    "gated-writes": gatedWrites,
  },
}
