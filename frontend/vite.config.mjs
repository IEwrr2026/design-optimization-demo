import { cpSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import autoImport from 'unplugin-auto-import/vite'
import setupExtend from 'unplugin-vue-setup-extend-plus/vite'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'

const local = relative => fileURLToPath(new URL(relative, import.meta.url))

// 预览与构建共用仓库内的模型、云图和站点图标，不依赖外部工程目录。
const publicDir = local('./.public')
mkdirSync(publicDir, { recursive: true })
for (const name of ['favicon.ico', 'research']) {
  cpSync(local('../' + name), local('./.public/' + name), { recursive: true })
}

export default defineConfig({
  base: './',
  publicDir,
  define: {
    'import.meta.env.VITE_APP_TITLE': JSON.stringify('航空装备质量追溯系统'),
    'import.meta.env.VITE_APP_BASE_API': JSON.stringify('/demo-api')
  },
  plugins: [
    vue(),
    autoImport({
      imports: ['vue', 'vue-router', 'pinia', {
        '@/utils/dict': ['useDict'],
        '@/utils/ruoyi': ['selectDictLabel']
      }],
      dts: false
    }),
    setupExtend(),
    createSvgIconsPlugin({
      iconDirs: [local('./src/assets/icons/svg')],
      symbolId: 'icon-[dir]-[name]'
    })
  ],
  resolve: {
    alias: { '@': local('./src'), '~': local('.') },
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
  },
  server: {
    host: '127.0.0.1',
    fs: { allow: [local('.'), local('../data')] }
  },
  build: {
    chunkSizeWarningLimit: 2200,
    rollupOptions: {
      output: {
        chunkFileNames: chunk => chunk.name === 'ansys-stress-placeholder' ? 'assets/simulation-view-[hash].js' : 'assets/[name]-[hash].js',
        assetFileNames: asset => asset.name?.startsWith('ansys-stress-placeholder.') ? 'assets/simulation-view-[hash][extname]' : 'assets/[name]-[hash][extname]'
      }
    }
  },
  css: {
    postcss: { plugins: [{ postcssPlugin: 'remove-charset', AtRule: { charset(rule) { rule.remove() } } }] }
  }
})
