import fs from "node:fs"
import { fileURLToPath, URL } from "node:url"

import toml from "toml"

import { defineConfig, loadEnv } from "vite"
import vue from "@vitejs/plugin-vue"
import vuetify from "vite-plugin-vuetify"

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const tomlData = fs.readFileSync("../../pyproject.toml", "utf8")
    const tomlObj = toml.parse(tomlData)
    const version = tomlObj.project.version

    // eslint-disable-next-line no-undef
    process.env = { ...process.env, VITE_DASHBOARD_VERSION: version }

    // eslint-disable-next-line no-undef
    const envFile = loadEnv(mode, `${process.cwd()}/../..`, "")

    // Galaxy doesn't allow cross-origin requests from localhost. With GALAXY_PROXY=true, the browser sends
    // everything to this server, which forwards it to Django or Galaxy. Galaxy session cookies aren't available
    // here, so requests are authenticated with the mock user's API key.
    let proxy = undefined
    if (envFile.GALAXY_PROXY === "true") {
        // eslint-disable-next-line no-undef
        process.env.VITE_GALAXY_URL = "http://localhost:5173"

        const apiKey = envFile.VITE_MOCK_USER_API_KEY
        proxy = {
            [`^${envFile.VITE_BASE_PATH}api/(vuetify_config|status|issue)/`]:
                "http://localhost:8080",
            "^/api/": {
                changeOrigin: true,
                headers: apiKey ? { "x-api-key": apiKey } : {},
                target: envFile.GALAXY_URL
            }
        }
    }

    return {
        base: envFile.VITE_BASE_PATH,
        esbuild: {
            supported: {
                "top-level-await": true
            }
        },
        envDir: "../..",
        plugins: [vue(), vuetify()],
        resolve: {
            alias: {
                "@": fileURLToPath(new URL("./src", import.meta.url))
            }
        },
        server: {
            hmr: {
                clientPort: 5173
            },
            proxy
        }
    }
})
