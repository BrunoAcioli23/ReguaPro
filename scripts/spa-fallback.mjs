// GitHub Pages não tem rewrite: servir index.html como 404.html faz as rotas do React funcionarem.
import { copyFileSync } from 'node:fs'
copyFileSync('dist/index.html', 'dist/404.html')
