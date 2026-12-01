// 로컬 개발용 API 서버 (포트 8000). Vite가 /api 요청을 여기로 프록시한다.
// 루트의 .env 를 읽는다. 예: TURSO_DATABASE_URL=file:local.db
import http from 'node:http'

try {
  process.loadEnvFile()
} catch {
  // .env 없으면 환경변수만 사용
}
const { default: handler } = await import('./app.js')

http.createServer(handler).listen(8000, '127.0.0.1', () => {
  console.log('API 서버: http://127.0.0.1:8000/api')
})
