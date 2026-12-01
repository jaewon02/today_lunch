// Vercel 서버리스 진입점: /api/* 요청은 vercel.json rewrite로 모두 여기로 온다.
export { default } from '../server/app.js'
