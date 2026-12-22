import { buildConfig, solidPane } from 'solidos-toolkit/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    solidPane({
      litDecoratorPaths: ['src/modules']
    })
  ],
  build: buildConfig({ entry: 'src/index.ts' }),
  test: {
    environment: 'happy-dom'
  }
})
