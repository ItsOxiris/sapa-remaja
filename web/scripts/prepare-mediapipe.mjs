import { cp } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const packageRoot = dirname(require.resolve("@mediapipe/tasks-vision"));

// The package's JavaScript and WASM must come from the same locked version.
await cp(join(packageRoot, "wasm"), new URL("../public/mediapipe/runtime", import.meta.url), {
  recursive: true,
});
