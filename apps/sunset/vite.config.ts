import { defineConfig, loadEnv } from "vite"

const config = defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, "")

  return {
    server: {
      port: Number(env.PORT ?? 3006),
      strictPort: true,
      allowedHosts: [".trycloudflare.com"],
    },
  }
})

export default config
