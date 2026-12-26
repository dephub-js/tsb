# @dephub/tsb 🛠️

> Type-check and build TypeScript projects with alias rewriting, import extension conversion, and compile-time defines.

[![NPM version](https://img.shields.io/npm/v/@dephub/tsb.svg?style=flat)](https://npmjs.org/package/@dephub/tsb)
[![ESM-only](https://img.shields.io/badge/ESM-only-brightgreen?style=flat)](https://nodejs.org/)

## Features ✨

- ✅ Type-checks before emitting and skips output when diagnostics are found.
- 🔀 Rewrites path aliases in `import` and `export` declarations to relative paths (package.json imports required).
- 🔗 Converts TypeScript extensions in those declarations to JavaScript ones.
- 🧩 Replaces identifiers with `define` values, including fields from `package.json`.
- ✂️ Skips declaration files for selected source files.

---

## Installation 📦

- npm: `npm install @dephub/tsb`
- pnpm: `pnpm add @dephub/tsb`
- yarn: `yarn add @dephub/tsb`
- bun: `bun add @dephub/tsb`

---

## Usage 🎯

### CLI 💻

```sh
# Build using tsconfig.build.json (falls back to tsconfig.json)
tsb build

# Use a custom config without build logs
tsb build --tsconfig tsconfig.custom.json --silent

# Pass extra tsc flags (e.g., --strict)
tsb build -- --strict
```

### API 🧩

```ts
import { builder } from '@dephub/tsb';

await builder({
  tsconfig: 'tsconfig.custom.json',
  emptyOutDir: false,
});
```

### Configuration ⚙️

`define` and `excludeDeclarations` are top-level keys in your tsconfig file. A `define` value starting with `$` is read from `package.json`.

**`tsconfig.build.json`**

```json
{
  "compilerOptions": {
    "noEmit": false,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "define": {
    "__PKG_VERSION__": "$version"
  },
  "exclude": ["**/*.test.ts", "node_modules", "dist"],
  "excludeDeclarations": ["src/cli.ts"]
}
```

### Available exports

| Category  | Exports          |
| --------- | ---------------- |
| **Build** | `builder`        |
| **Types** | `BuilderOptions` |

---

## License 📄

MIT License – see [LICENSE](LICENSE) for details.

**Author:** Estarlin R ([estarlincito.com](https://estarlincito.com))
