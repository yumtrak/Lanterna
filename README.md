# Lanterna

Biblioteca online de **clássicos em domínio público, em português**, com leitor próprio.
Projeto Final do curso: **React** (frontend) + **Java/Spring Boot** (API) + **MySQL** (banco).

> **Estado:** Fase 1 (fundações) em andamento. Este README será completado na Fase 7.

## Estrutura

```
backend/            API em Java + Spring Boot (Maven Wrapper)   -> ainda a criar (ver backend/LEIA-ME.md)
frontend/           React + Vite
catalogo/           textos e metadados dos livros (seed do banco)
tools/importador/   script que gera catalogo/ a partir do Project Gutenberg
legado/             versão antiga (HTML/CSS/JS + Node), só consulta
docs/baseline/      imagens de referência do visual
```

## Rodar o frontend (já funciona)

Requisitos: Node 20+ (testado com 22 e 24).

```powershell
cd frontend
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes
npm run build    # versão de produção
```

Sem o backend no ar, a página mostra "Backend: offline". Isso é esperado na Fase 1.
