# SEO — passos no painel Cloudflare + Search Console (Fábio)

O que já está no código (Fase 6, 2026-12-19): rotas de marketing
pré-renderizadas por idioma (home, preços, privacidade, termos e 4 guias,
40 arquivos), canonical/hreflang/OG/Twitter/JSON-LD no HTML inicial,
`og-image.png` (+ `.svg`), sitemap com 32 URLs localizadas + `lastmod`,
robots, 404 real (`wrangler.jsonc` → `not_found_handling: "404-page"` +
`404.html`) e rewrites de `/login`, `/join`, `/p/*`, `/site` para
`app-shell.html` em `public/_redirects`.

O que o `_redirects` NÃO consegue fazer (arquivo só enxerga o caminho,
não o host nem o esquema): `www → apex` e `http → https`. Isso é regra
no painel Cloudflare, uma vez só:

## 1. www → apex (301, preservando caminho e query)
Cloudflare → domínio `crushthequote.com` → **Rules → Redirect Rules →
Create rule**:
- Nome: `www to apex`
- When incoming requests match: **Hostname equals** `www.crushthequote.com`
  (expressão: `(http.host eq "www.crushthequote.com")`)
- Then: **Dynamic redirect**, expressão
  `concat("https://crushthequote.com", http.request.uri.path)`,
  status **301**, **Preserve query string** ligado.
- Pré-requisito: registro DNS `www` existindo e proxied (nuvem laranja)
  apontando para o Worker; sem proxy a regra não roda.

## 2. http → https
Cloudflare → **SSL/TLS → Edge Certificates**:
- **Always Use HTTPS**: On.
- **Automatic HTTPS Rewrites**: On.
- HSTS já vai no `_headers` (`Strict-Transport-Security`); não precisa
  duplicar no painel.

## 3. (Opcional) robots do subdomínio app
O mesmo `robots.txt` serve apex e `app.`; ele já bloqueia `/login`,
`/join` e `/p/`. Para bloquear o subdomínio inteiro sem afetar o site,
seria preciso uma regra/Worker por host — não é necessário hoje porque
`/login`, `/join`, `/p/*` e `app-shell.html` já têm `X-Robots-Tag:
noindex` no `_headers`.

## 4. Google Search Console (conta Google do Fábio, ~5 min)
1. search.google.com/search-console → **Adicionar propriedade** →
   **Domínio** → `crushthequote.com`.
2. Copiar o registro TXT que o Google mostrar e criar no Cloudflare →
   **DNS → Records → Add record**: tipo `TXT`, nome `@`, conteúdo =
   valor colado. Voltar ao Search Console e clicar **Verificar**
   (pode levar alguns minutos).
3. **Sitemaps** (menu esquerdo) → enviar `sitemap.xml`.
4. **Inspeção de URL** → testar `https://crushthequote.com/pt-br/` e
   `https://crushthequote.com/en/estimate-template/` → **Solicitar
   indexação** nas páginas principais (home 4 idiomas + guias EN).
5. Conferir em **Configurações → Cobertura/Páginas** depois de alguns
   dias: páginas indexadas vs. excluídas (404 e noindex são esperados).

## Conferência rápida depois do deploy
- `https://www.crushthequote.com/pt-br/prices/` → 301 para o apex.
- `http://crushthequote.com/` → 301 para https.
- `https://crushthequote.com/pagina-que-nao-existe/` → **404** (não 200).
- `https://app.crushthequote.com/login` e um link `/p/...` real abrem
  normalmente (rewrite para o app).
- Ver código-fonte de `/fr/devis-peinture/`: título/descrição/canonical
  em francês já no HTML inicial, sem depender de JavaScript.
