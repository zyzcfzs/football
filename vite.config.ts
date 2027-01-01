import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative chunks and asset URLs also work below https://owner.github.io/repo/.
export default defineConfig({ base: './', plugins: [react()] })
