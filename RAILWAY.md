# Deploy no Railway — CRM ARCO ADS

Guia para publicar com SQLite persistente (volume), Meta Ads e login.

## Pré-requisitos

- Conta em [railway.app](https://railway.app)
- Repositório Git (GitHub) com o código do projeto
- Token Meta (`META_ACCESS_TOKEN`) e ID da conta (`act_...`)
- Senha forte para o CRM

---

## Parte 1 — Enviar o código para o GitHub

No Mac, no pasta do projeto:

```bash
cd ~/Projects/crm-arco-ads
git init
git add .
git commit -m "CRM ARCO ADS — deploy Railway"
```

Crie um repositório vazio no GitHub (ex.: `crm-arco-ads`), depois:

```bash
git remote add origin https://github.com/SEU_USUARIO/crm-arco-ads.git
git branch -M main
git push -u origin main
```

> Não commite o arquivo `.env` (já está no `.gitignore`).

---

## Parte 2 — Criar o projeto no Railway

1. Acesse [railway.app](https://railway.app) → **Dashboard**.
2. **New Project** → **Deploy from GitHub repo**.
3. Autorize o GitHub e escolha o repositório `crm-arco-ads`.
4. O Railway cria um **Service** automaticamente.

---

## Parte 3 — Volume (banco SQLite persistente)

Sem volume, os dados somem a cada redeploy.

1. No service, aba **Settings** (ou clique nos três pontos do service).
2. Role até **Volumes** → **Add Volume**.
3. **Mount Path:** `/data`
4. Confirme.

O banco ficará em `/data/prod.db`.

---

## Parte 4 — Variáveis de ambiente

Aba **Variables** do service → **RAW Editor** ou adicione uma a uma:

```env
NODE_ENV=production

DATABASE_URL=file:/data/prod.db

META_ACCESS_TOKEN=cole_seu_token_long_lived_aqui
META_AD_ACCOUNT_ID=act_148774689898357
META_INSIGHTS_DATE_PRESET=maximum

AUTH_SECRET=cole_aqui_32_caracteres_ou_mais
CRM_ACCESS_PASSWORD=SuaSenhaForte2026

TARGET_ROAS=2
TARGET_CPA=150
MAX_CPM=80
```

### Gerar AUTH_SECRET

No terminal:

```bash
openssl rand -hex 32
```

Cole o resultado em `AUTH_SECRET` (mínimo 16 caracteres).

### Opcional — OpenAI (agente IA)

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

### Opcional — Sync automático com site fechado (cron)

```bash
openssl rand -hex 24
```

```env
META_SYNC_CRON_SECRET=cole_o_valor_gerado
```

Use o mesmo valor no cron (Parte 8).

**Apply changes** / salvar. O Railway redeploya sozinho.

---

## Parte 5 — Comandos de build e start

Aba **Settings** → **Deploy**:

| Campo | Valor |
|--------|--------|
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Root Directory** | *(vazio — raiz do repo)* |
| **Watch Paths** | *(padrão)* |

O `npm start` do projeto já roda `prisma migrate deploy` e depois `next start -H 0.0.0.0`.

---

## Parte 6 — Rede pública (URL)

1. Aba **Settings** → **Networking** → **Generate Domain**.
2. Railway gera algo como: `crm-arco-ads-production.up.railway.app`.
3. Opcional: **Custom Domain** (ex. `crm.seudominio.com`) com CNAME apontando para o Railway.

---

## Parte 7 — Primeiro deploy e teste

1. Aba **Deployments** → aguarde status **Success** (build pode levar 3–8 min na primeira vez).
2. Abra a URL pública → tela de **Login**.
3. Entre com `CRM_ACCESS_PASSWORD`.
4. Vá em **Meta Ads** (ou Configurações) → **Sincronizar com Meta**.
5. Aguarde ~30–60 s (sync pesada).
6. Volte ao **Dashboard** — gastos, vendas (20), Respondi (329), alcance devem aparecer.

### Se o deploy falhar no build

- Logs em **Deployments** → clique no deploy → **View logs**.
- Erro com `better-sqlite3`: no plano gratuito às vezes falha; use plano **Hobby** ou superior.
- Erro Prisma: confira se `DATABASE_URL=file:/data/prod.db` e se o **volume** está em `/data`.

### Se login não aparecer

- Faltam `AUTH_SECRET` (16+ chars) ou `CRM_ACCESS_PASSWORD` → CRM fica aberto sem login.

---

## Parte 8 — Cron (sync a cada 10 min, opcional)

Só funciona se definiu `META_SYNC_CRON_SECRET`.

1. No **projeto** Railway (não só no service): **Add New** → **Cron Job**.
2. Ligue ao mesmo repositório ou use **HTTP Request**:
   - **Schedule:** `*/10 * * * *` (a cada 10 minutos)
   - **Method:** POST
   - **URL:** `https://SUA-URL.up.railway.app/api/meta/sync`
   - **Header:** `Authorization: Bearer SEU_META_SYNC_CRON_SECRET`

Alternativa: plugin **Cron** no service com comando:

```bash
curl -sS -X POST -H "Authorization: Bearer $META_SYNC_CRON_SECRET" https://SUA-URL.up.railway.app/api/meta/sync
```

Com aba do dashboard aberta, o sync a cada 2 min no navegador continua funcionando sem cron.

---

## Parte 9 — Leads do site no CRM

O formulário (Respondi / site) **não** envia leads sozinho para o CRM. Configure o webhook do site para:

```http
POST https://SUA-URL.up.railway.app/api/leads
Content-Type: application/json

{
  "name": "Nome",
  "phone": "+5511999999999",
  "email": "email@exemplo.com",
  "metaCampaignId": "120245629740920770",
  "utmSource": "meta",
  "utmCampaign": "campanha"
}
```

---

## Parte 10 — Manutenção

| Tarefa | Quando |
|--------|--------|
| Renovar `META_ACCESS_TOKEN` | Antes de expirar (~60 dias) |
| Backup do volume | Periodicamente (download `/data/prod.db` via Railway CLI ou snapshot) |
| Alterar período Meta | Mudar `META_INSIGHTS_DATE_PRESET` e sincronizar |
| Ver logs | Service → **Logs** |

### Backup rápido (Railway CLI)

```bash
npm i -g @railway/cli
railway login
railway link
railway run cat /data/prod.db > backup-prod.db
```

---

## Checklist final

- [ ] Repositório no GitHub
- [ ] Service Railway conectado ao repo
- [ ] Volume montado em `/data`
- [ ] `DATABASE_URL=file:/data/prod.db`
- [ ] `META_ACCESS_TOKEN` + `META_AD_ACCOUNT_ID`
- [ ] `AUTH_SECRET` + `CRM_ACCESS_PASSWORD`
- [ ] Domínio público gerado
- [ ] Deploy Success
- [ ] Login OK
- [ ] Sync Meta OK
- [ ] Dashboard com números corretos
- [ ] (Opcional) Cron + `META_SYNC_CRON_SECRET`

---

## Custos estimados

- Railway Hobby: ~US$ 5/mês + uso
- Volume: incluído no plano com limite de GB

---

## Suporte

Problemas comuns: token Meta inválido → sync retorna erro em Meta Ads; volume ausente → banco zera a cada deploy; senha errada → não passa do login.
