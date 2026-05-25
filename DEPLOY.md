# Publicar o CRM na Vercel (com senha)

## 1. Repositório Git

Envie o projeto para GitHub, GitLab ou Bitbucket:

```bash
cd ~/Projects/crm-arco-ads
git init   # se ainda não tiver
git add .
git commit -m "CRM ARCO ADS"
git remote add origin https://github.com/SEU_USUARIO/crm-arco-ads.git
git push -u origin main
```

## 2. Importar na Vercel

1. Acesse [vercel.com](https://vercel.com) e faça login.
2. **Add New → Project** e importe o repositório.
3. Framework: **Next.js** (detectado automaticamente).
4. Build Command (recomendado):

   ```bash
   prisma generate && next build
   ```

## 3. Variáveis de ambiente (Vercel → Settings → Environment Variables)

### Obrigatórias para o CRM funcionar

| Variável | Exemplo |
|----------|---------|
| `META_ACCESS_TOKEN` | token long-lived do Meta |
| `META_AD_ACCOUNT_ID` | `act_123456789` |
| `DATABASE_URL` | ver seção **Banco de dados** abaixo |

### Senha de acesso (recomendado em produção)

| Variável | Descrição |
|----------|-----------|
| `AUTH_SECRET` | String aleatória com **16+ caracteres** (gere com `openssl rand -hex 32`) |
| `CRM_ACCESS_PASSWORD` | Uma senha para você e sua equipe |
| `CRM_ACCESS_PASSWORDS` | Opcional: várias senhas separadas por vírgula |

Exemplo:

```
AUTH_SECRET=a1b2c3d4e5f6...
CRM_ACCESS_PASSWORD=MinhaSenhaForte2026!
CRM_ACCESS_PASSWORDS=senha-joao,senha-maria
```

Sem `AUTH_SECRET` + senha, o CRM fica **aberto** (útil só em desenvolvimento local).

### Opcionais

- `OPENAI_API_KEY` — agente de IA
- `TARGET_ROAS`, `TARGET_CPA`, `MAX_FREQUENCY`

## 4. Banco de dados na Vercel (importante)

O projeto usa **SQLite** no computador (`dev.db`). Na Vercel o disco é **efêmero**: os dados somem a cada deploy e o `better-sqlite3` pode falhar no build.

Para produção, use um banco hospedado:

### Opção A — Turso (SQLite na nuvem, mais simples)

1. Crie conta em [turso.tech](https://turso.tech).
2. Crie um banco e copie a URL `libsql://...`.
3. Na Vercel, defina `DATABASE_URL` com essa URL.
4. Ajuste o Prisma para `provider = "sqlite"` com driver libSQL (migração futura) **ou** use Postgres (opção B).

### Opção B — Vercel Postgres / Neon (recomendado para produção)

1. No painel Vercel: **Storage → Create Database → Postgres** (ou conecte [Neon](https://neon.tech)).
2. Copie `DATABASE_URL` (connection string `postgresql://...`).
3. Altere `prisma/schema.prisma` para `provider = "postgresql"`.
4. Rode migrações: `npx prisma migrate deploy` (localmente apontando para a URL de produção, ou via script no build).

Enquanto o banco continuar só em SQLite local, o deploy na Vercel **compila**, mas **não persiste** campanhas/leads entre acessos.

## 5. Deploy

Após salvar as variáveis, clique **Deploy**. A URL será algo como `https://crm-arco-ads.vercel.app`.

Quem abrir o link verá a tela de **login** (se a senha estiver configurada).

## 6. Alternativa: senha só na Vercel (sem código)

No plano **Pro** da Vercel existe **Deployment Protection → Password Protection** na URL inteira. Serve como camada extra, mas não substitui login por usuário — use as variáveis acima para controle fino.

## Checklist rápido

- [ ] Repositório no Git
- [ ] Projeto na Vercel
- [ ] `META_*` configurado
- [ ] Banco na nuvem (Turso/Postgres), não `file:./dev.db`
- [ ] `AUTH_SECRET` + `CRM_ACCESS_PASSWORD`
- [ ] Primeiro acesso: login → **Atualizar do Meta Ads**
