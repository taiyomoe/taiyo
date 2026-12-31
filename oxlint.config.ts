import { defineConfig } from "oxlint"

const relativePackageImport = {
  regex: "^(\\.\\./)+[a-z-]+/src(/|$)",
  message: "Import other workspace packages by name (@taiyomoe/*), not by relative path.",
}
const webImportPaths = [
  {
    name: "@taiyomoe/db",
    message:
      "The root entry pulls the database driver into the bundle. Import a browser-safe subpath (@taiyomoe/db/constants, /cosmetics, …).",
  },
  {
    name: "@takumi-rs/helpers/jsx",
    message: "Its types add a `tw` prop to every React element and break @taiyomoe/ui.",
  },
]
const webImportPatterns = [
  relativePackageImport,
  {
    regex: "^@hugeicons/",
    message:
      "Use the icons in @taiyomoe/ui/components/icons: they take `sx`, raw Hugeicons do not.",
  },
  {
    regex: "^@taiyomoe/api(/|$)",
    allowTypeImports: true,
    message:
      "Only `import type` from @taiyomoe/api: a value import pulls the server, and its live `serve()`, into the client.",
  },
]
const queryOptionsOutsideFeatureApi = {
  name: "@tanstack/react-query",
  importNames: ["queryOptions", "infiniteQueryOptions"],
  message:
    "Declare query options in the feature's api/ folder (src/features/<feature>/api/), one factory per endpoint, and import them from there.",
}
// Tables whose writes must go through one module, because that module holds an invariant.
const gatedTables = [
  {
    table: "notifications",
    methods: ["insertInto"],
    allow: ["apps/api/src/utils/notifications/notify.ts", "packages/queue/src/"],
    message:
      "Write notifications through `notify` (apps/api/src/utils/notifications/notify.ts): it skips the actor and opted-out recipients, gathers likes per target and publishes after commit.",
  },
  {
    table: "searchOutbox",
    methods: ["insertInto"],
    allow: [
      "apps/api/src/handlers/reindex-media-handler.ts",
      "packages/search/src/medias/init-medias-index.ts",
    ],
    message:
      "Postgres triggers on the source tables fill the outbox in the writing transaction. Read a new table in the media document? Add a trigger for it instead.",
  },
  {
    table: "groupMemberships",
    methods: ["insertInto", "updateTable", "deleteFrom"],
    allow: [
      "apps/api/src/group-membership.ts",
      "apps/api/src/utils/group-creation-requests.ts",
      "apps/api/src/utils/group-invitations.ts",
    ],
    message:
      "Change memberships through apps/api/src/group-membership.ts: it locks the group so an owned group never loses its last owner.",
  },
]

export default defineConfig({
  plugins: [
    "eslint",
    "typescript",
    "unicorn",
    "react",
    "react-perf",
    "oxc",
    "import",
    "node",
    "promise",
    "vitest",
  ],
  jsPlugins: ["@stylistic/eslint-plugin", "@stylexjs/eslint-plugin", "./tooling/oxlint/plugin.ts"],
  options: {
    typeAware: true,
    typeCheck: true,
  },
  categories: {
    correctness: "error",
  },
  ignorePatterns: [
    ".claude/**",
    "apps/web/public/**",
    "apps/web/src/routeTree.gen.ts",
    "apps/maintenance/src/routeTree.gen.ts",
  ],
  overrides: [
    {
      files: ["./tooling/scripts/src/**/*.ts"],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: [
        "apps/web/src/**",
        "apps/maintenance/src/**",
        "apps/sunset/src/**",
        "apps/storybook/**",
        "packages/ui/src/**",
      ],
      rules: {
        "taiyo/no-raw-colors": "error",
      },
    },
    {
      files: ["apps/web/src/**", "apps/maintenance/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [...webImportPaths, queryOptionsOutsideFeatureApi],
            patterns: webImportPatterns,
          },
        ],
        "taiyo/no-instanceof-api-error": "error",
      },
    },
    {
      files: [
        "apps/web/src/features/*/api/**",
        "apps/maintenance/src/features/*/api/**",
        "apps/web/src/lib/session.ts",
      ],
      rules: {
        "no-restricted-imports": ["error", { paths: webImportPaths, patterns: webImportPatterns }],
      },
    },
    {
      files: ["apps/storybook/src/stories/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "@storybook/react-vite",
                importNames: ["Meta", "StoryObj"],
                message:
                  "Stories use CSF Next: `const meta = preview.meta({...})` and `meta.story({...})`, typed by inference.",
              },
              { name: "@storybook/test", message: "Import from `storybook/test`." },
            ],
            patterns: [relativePackageImport],
          },
        ],
      },
    },
    {
      files: ["apps/web/src/lib/envelope.ts"],
      rules: {
        "taiyo/no-instanceof-api-error": "off",
      },
    },
    {
      files: ["apps/api/src/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "hono-openapi",
                importNames: ["validator"],
                message:
                  "Use the validate*/check* middlewares: they fail inside the API envelope and document the request.",
              },
            ],
            patterns: [relativePackageImport],
          },
        ],
      },
    },
    {
      files: ["apps/api/src/handlers/**"],
      rules: {
        "taiyo/no-raw-json-response": "error",
      },
    },
    {
      files: [
        "**/__tests__/**",
        "**/__integration-tests__/**",
        "packages/db/src/migrations/**",
        "packages/db/src/seeds/**",
        "packages/db/src/fixtures/**",
      ],
      rules: {
        "taiyo/gated-writes": "off",
      },
    },
    {
      // Artwork, and renderers that cannot read CSS variables (WebGL, GLSL, OG images).
      files: [
        "**/__tests__/**",
        "apps/storybook/src/stories/ColorPicker.stories.tsx",
        "apps/web/src/components/avatar-border/borders/**",
        "apps/web/src/components/user-name/user-name.tsx",
        "apps/web/src/features/og/**",
        "apps/web/src/features/reader/lib/reader-settings.ts",
        "apps/web/src/features/settings/components/*-mascot.tsx",
        "apps/web/src/features/shop/scene/**",
        "packages/ui/src/components/logos/**",
        "packages/ui/src/components/ui/color-picker.tsx",
        "packages/ui/src/utils/color.ts",
        "packages/ui/src/utils/scene/**",
      ],
      rules: {
        "taiyo/no-raw-colors": "off",
      },
    },
    {
      files: ["**/__integration-tests__/**", "**/__tests__/**"],
      rules: {
        "react-hooks/rules-of-hooks": "off",
      },
    },
    {
      files: ["**/__integration-tests__/setup.ts"],
      rules: {
        "vitest/require-top-level-describe": "off",
      },
    },
  ],
  rules: {
    "array-callback-return": [
      "error",
      { allowImplicit: false, allowVoid: true, checkForEach: true },
    ],
    "arrow-body-style": ["error", "as-needed"],
    curly: ["error", "all"],
    "default-param-last": "error",
    eqeqeq: ["error", "always"],
    "func-names": "error",
    "func-style": ["error", "declaration", { allowArrowFunctions: true }],
    "guard-for-in": "error",
    "max-nested-callbacks": ["error", 3],
    "new-cap": [
      "error",
      { capIsNewExceptions: ["Scalar"], capIsNewExceptionPattern: "^\\w+Audit\\." },
    ],
    "no-alert": "error",
    "no-case-declarations": "error",
    "no-console": "warn",
    "no-constructor-return": "error",
    "no-duplicate-imports": ["error", { includeExports: true, allowSeparateTypeImports: true }],
    "no-else-return": "error",
    "no-empty": "error",
    "no-eq-null": "error",
    "no-extend-native": "error",
    "no-extra-label": "error",
    "no-implicit-coercion": "error",
    "no-labels": "error",
    "no-lone-blocks": "error",
    "no-lonely-if": "error",
    "no-loop-func": "error",
    "no-multi-assign": "error",
    "no-multi-str": "error",
    "no-nested-ternary": "error",
    "no-new": "error",
    "no-new-func": "error",
    "no-new-wrappers": "error",
    "no-object-constructor": "error",
    "no-param-reassign": "error",
    "no-promise-executor-return": ["error", { allowVoid: true }],
    "no-proto": "error",
    "no-prototype-builtins": "error",
    "no-regex-spaces": "error",
    "no-restricted-imports": [
      "error",
      {
        patterns: [relativePackageImport],
      },
    ],
    "no-return-assign": ["error", "always"],
    "no-script-url": "error",
    "no-self-compare": "error",
    "no-sequences": "error",
    "no-shadow": "error",
    "no-template-curly-in-string": "error",
    "no-throw-literal": "error",
    "no-unexpected-multiline": "error",
    "no-unmodified-loop-condition": "error",
    "no-unneeded-ternary": ["error", { defaultAssignment: false }],
    "no-unused-expressions": ["error", { enforceForJSX: true }],
    "no-useless-call": "error",
    "no-useless-computed-key": ["error", { enforceForClassMembers: true }],
    "no-useless-concat": "error",
    "no-useless-constructor": "error",
    "no-useless-return": "error",
    "no-var": "error",
    "no-warning-comments": ["error", { terms: ["todo"] }],
    "object-shorthand": ["error", "always"],
    "operator-assignment": ["error", "always"],
    "prefer-const": ["error", { destructuring: "any", ignoreReadBeforeAssign: false }],
    "prefer-exponentiation-operator": "error",
    "prefer-numeric-literals": "error",
    "prefer-object-has-own": "error",
    "prefer-object-spread": "error",
    "prefer-promise-reject-errors": "error",
    "prefer-rest-params": "error",
    "prefer-spread": "error",
    "prefer-template": "error",
    radix: "error",
    "symbol-description": "error",
    yoda: "error",

    "@stylistic/padding-line-between-statements": [
      "error",
      {
        blankLine: "always",
        prev: "*",
        next: [
          "break",
          "case",
          "cjs-export",
          "class",
          "continue",
          "do",
          "export",
          "for",
          "if",
          "return",
          "switch",
          "try",
          "while",
        ],
      },
      {
        blankLine: "always",
        prev: [
          "cjs-export",
          "class",
          "const",
          "do",
          "export",
          "for",
          "if",
          "let",
          "switch",
          "try",
          "while",
        ],
        next: "*",
      },
      {
        blankLine: "never",
        prev: ["const", "let"],
        next: ["const", "let"],
      },
    ],
    "@stylistic/wrap-iife": ["error", "inside"],

    "@stylexjs/enforce-extension": "error",
    "@stylexjs/valid-styles": "error",
    "@stylexjs/no-conflicting-props": "error",
    "@stylexjs/no-nonstandard-styles": "error",
    "@stylexjs/no-legacy-contextual-styles": "error",
    "@stylexjs/no-lookahead-selectors": "error",
    "@stylexjs/valid-shorthands": "error",
    "@stylexjs/no-unused": "error",
    "@stylexjs/sort-keys": "error",

    "taiyo/no-sx-on-third-party": "error",
    "taiyo/sx-requires-stylex-import": "error",
    "taiyo/no-inline-queries": "error",
    "taiyo/require-audited-route": "error",
    "taiyo/gated-writes": ["error", gatedTables],

    "import/first": "error",
    "import/namespace": ["error", { allowComputed: true }],
    "import/no-mutable-exports": "error",
    "import/no-self-import": "error",

    "react-hooks/exhaustive-deps": "error",
    "react-hooks/rules-of-hooks": "error",
    "react/no-array-index-key": "error",
    "react/no-unstable-nested-components": "error",

    "typescript/adjacent-overload-signatures": "error",
    "typescript/array-type": ["error", { default: "array-simple", readonly: "array-simple" }],
    "typescript/ban-ts-comment": ["error", { minimumDescriptionLength: 10 }],
    "typescript/consistent-generic-constructors": "error",
    "typescript/consistent-indexed-object-style": "error",
    "typescript/consistent-return": "error",
    "typescript/consistent-type-assertions": "error",
    "typescript/consistent-type-definitions": ["error", "type"],
    "typescript/consistent-type-imports": ["error", { disallowTypeAnnotations: false }],
    "typescript/dot-notation": "error",
    "typescript/no-confusing-non-null-assertion": "error",
    "typescript/no-confusing-void-expression": "error",
    "typescript/no-deprecated": "error",
    "typescript/no-dynamic-delete": "error",
    "typescript/no-empty-object-type": ["error", { allowInterfaces: "with-single-extends" }],
    "typescript/no-explicit-any": "error",
    "typescript/no-import-type-side-effects": "error",
    "typescript/no-inferrable-types": "error",
    "typescript/no-invalid-void-type": "error",
    "typescript/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
    "typescript/no-mixed-enums": "error",
    "typescript/no-namespace": "error",
    "typescript/no-non-null-asserted-nullish-coalescing": "error",
    "typescript/no-non-null-assertion": "error",
    "typescript/no-require-imports": "error",
    "typescript/no-restricted-types": [
      "error",
      {
        types: {
          FC: {
            message: "Type the props explicitly; use React.ComponentType for components as values.",
          },
          "React.FC": {
            message: "Type the props explicitly; use React.ComponentType for components as values.",
          },
          FunctionComponent: {
            message: "Type the props explicitly; use React.ComponentType for components as values.",
          },
          "React.FunctionComponent": {
            message: "Type the props explicitly; use React.ComponentType for components as values.",
          },
        },
      },
    ],
    "typescript/no-unnecessary-boolean-literal-compare": "error",
    "typescript/no-unnecessary-condition": "error",
    "typescript/no-unnecessary-template-expression": "error",
    "typescript/no-unnecessary-type-arguments": "error",
    "typescript/no-unnecessary-type-assertion": "error",
    "typescript/no-unnecessary-type-constraint": "error",
    "typescript/no-unnecessary-type-conversion": "error",
    "typescript/no-unnecessary-type-parameters": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-enum-comparison": "error",
    "typescript/no-unsafe-function-type": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/no-unsafe-type-assertion": "error",
    "typescript/only-throw-error": [
      "error",
      {
        allow: [
          {
            from: "package",
            package: "@tanstack/router-core",
            name: ["Redirect", "NotFoundError"],
          },
        ],
      },
    ],
    "typescript/prefer-find": "error",
    "typescript/prefer-for-of": "error",
    "typescript/prefer-function-type": "error",
    "typescript/prefer-includes": "error",
    "typescript/prefer-literal-enum-member": "error",
    "typescript/prefer-nullish-coalescing": "error",
    "typescript/prefer-optional-chain": "error",
    "typescript/prefer-reduce-type-parameter": "error",
    "typescript/prefer-regexp-exec": "error",
    "typescript/prefer-string-starts-ends-with": "error",
    "typescript/require-await": "error",
    "typescript/restrict-plus-operands": [
      "error",
      {
        allowAny: false,
        allowBoolean: false,
        allowNullish: false,
        allowNumberAndString: false,
        allowRegExp: false,
      },
    ],
    "typescript/restrict-template-expressions": [
      "error",
      { allowBoolean: true, allowNumber: true },
    ],
    "typescript/return-await": ["error", "error-handling-correctness-only"],
    "typescript/strict-boolean-expressions": "error",
    "typescript/strict-void-return": "error",
    "typescript/switch-exhaustiveness-check": "error",
    "typescript/unified-signatures": "error",
    "typescript/use-unknown-in-catch-callback-variable": "error",

    "unicorn/explicit-length-check": "error",
    "unicorn/no-array-for-each": "error",
    "unicorn/prefer-array-some": "error",
    "unicorn/prefer-object-from-entries": "error",

    "vitest/max-nested-describe": ["error", { max: 3 }],
    "vitest/no-identical-title": "error",
    "vitest/require-top-level-describe": "error",

    // Buggy: misfires on tests that import `test` from a custom setup helper.
    "vitest/no-standalone-expect": "off",
  },
})
