import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 로컬 개발: /api 로 시작하는 요청을 Node API 서버(npm run dev:api, 포트 8000)로 그대로 전달
// localhost 대신 127.0.0.1: Windows/Node에서 localhost가 IPv6(::1)로 풀리면
// 127.0.0.1에만 떠 있는 API 서버에 연결이 안 되는 문제를 피하기 위함
export default defineConfig({
  plugins: [react()],
  base: '/', // CloudFront 배포 루트에서 서빙
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  build: {
    outDir: 'dist',
  },
})
