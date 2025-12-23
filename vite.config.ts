import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy' // 之前截图里你有用到这个，别漏了

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: ['defaults', 'not IE 11', 'Android >= 7'],
      additionalLegacyPolyfills: ['regenerator-runtime/runtime'],
    }),
  ],
  base: './', // 你之前配置的
  
  // ▼▼▼ 这里是新添加的防扒和优化配置 ▼▼▼
  build: {
    // 1. 【核心】设为 false，防止生成 .map 文件
    // 这样别人只能看到乱码一样的压缩代码，看不到源码结构
    sourcemap: false,

    // 2. 开启压缩
    minify: 'esbuild',

    // 3. 提高静态资源的警告门槛
    chunkSizeWarningLimit: 1500,

    // 4. 配置 Rollup 选项进行代码分割
    rollupOptions: {
      output: {
        manualChunks(id) {
          // 把 node_modules 里的东西单独打包
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        }
      }
    },
    // 确保清空输出目录
    emptyOutDir: true,
  }
})