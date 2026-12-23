import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const publicUrl = loadEnv(mode, '.', 'VITE_').VITE_PUBLIC_URL
  let shareUrl: URL | undefined
  if (publicUrl) {
    shareUrl = new URL(publicUrl.endsWith('/') ? publicUrl : `${publicUrl}/`)
    if (!['https:', 'http:'].includes(shareUrl.protocol)) throw new Error('Yayın adresi geçerli bir web adresi olmalıdır.')
  }
  return {
    base: './',
    plugins: [
      react(),
      {
        name: 'health-path-paylasim',
        transformIndexHtml() {
          if (!shareUrl) return []
          return [
            { tag: 'meta', attrs: { property: 'og:url', content: shareUrl.href }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:image', content: new URL('icon-512.png?edition=hp', shareUrl).href }, injectTo: 'head' },
          ]
        },
      },
    ],
  }
})
