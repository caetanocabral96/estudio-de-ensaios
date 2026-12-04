# Estúdio de Ensaios Substack

App estático em um único arquivo HTML (Tailwind + Quill + Phosphor via CDN, dados no PocketBase).
Sem build: o Cloudflare Pages serve o diretório raiz como está.

## Publicação

- Produção: branch `main`, build command vazio, output directory `/`.
- `index.html` é a versão atual (v2). A v1 fica em `legacy/estudio-v1.html` e é acessível em `/legacy/estudio-v1.html`.
- Qualquer push em `main` gera um novo deploy automático no Pages.

Deploy automático ativo: push em `main` -> Cloudflare Pages (build vazio, sem instalar dependências).
