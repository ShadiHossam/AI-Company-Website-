import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';

const isO2switch = process.env.DEPLOY_TARGET === 'o2switch';

// o2switch now hosts both lenooai.com (production) and aicompany.usine.site (staging)
// under the same Node adapter, so `site` can no longer be inferred from DEPLOY_TARGET
// alone — each app sets its own SITE_URL env var (see node-selector.json on the server).
export default defineConfig({
  site: process.env.SITE_URL || 'https://lenooai.com',
  output: 'server',
  adapter: isO2switch ? node({ mode: 'standalone' }) : vercel(),
  trailingSlash: 'never',
  compressHTML: true,
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  integrations: [],
  redirects: {
    // No pricing hub yet: send the guessable URL to the pricing guide until one exists.
    '/pricing':                                 '/pricing/ai-automation-cost',
    // Merged into the AI agents and AI automation pages (December 2026).
    '/services/claude-agent-builds':            '/services/ai-agents',
    '/ar/services/claude-agent-builds':         '/ar/services/ai-agents',
    '/ar/services/ai-automation/business':      '/ar/services/ai-automation',
    '/pages/about':                             '/about',
    '/pages/about.html':                        '/about',
    '/pages/blog':                              '/blog',
    '/pages/blog.html':                         '/blog',
    '/pages/contact':                           '/contact',
    '/pages/contact.html':                      '/contact',
    '/pages/privacy':                           '/privacy',
    '/pages/privacy.html':                      '/privacy',
    '/pages/products':                          '/products',
    '/pages/products.html':                     '/products',
    '/pages/results':                           '/results',
    '/pages/results.html':                      '/results',
    '/pages/services':                          '/services',
    '/pages/services.html':                     '/services',
    '/pages/terms':                             '/terms',
    '/pages/terms.html':                        '/terms',
    '/services/custom-ai-development.html':     '/services/custom-ai-development',
    '/services/ai-training.html':               '/services/ai-training',
    '/services/ai-strategy.html':               '/services/ai-strategy',
    '/industries/real-estate.html':             '/industries/real-estate',
    '/industries/retail.html':                  '/industries/retail',
    '/industries/hospitality.html':             '/industries/hospitality',
    '/industries/logistics.html':               '/industries/logistics',
  },
});
