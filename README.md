# CRM ARCO ADS

CRM completo para gestão de leads, campanhas Meta Ads, análise de criativos e agente de IA para decisões de escala/pausa.

## Funcionalidades

- **Dashboard** — Investimento, ROAS, ROI, CPL, CPA, CAC, ticket médio, lucro líquido, leads, conversões, agendamentos e comparecimento
- **Leads** — Atribuição por campanha, anúncio e UTMs
- **Campanhas** — Sincronização com Meta Marketing API
- **Criativos** — Vencedores/ruins, CTR, CPL, retenção, ROAS, análises avançadas (hook, copy, emoção, CTA, duração)
- **Agente IA** — Recomenda escalar, pausar ou otimizar campanhas e criativos

## Início rápido

```bash
cd ~/Projects/crm-arco-ads
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Meta Ads

Configure no `.env`:

```
META_ACCESS_TOKEN=...
META_AD_ACCOUNT_ID=act_...
```

Em **Configurações → Meta Ads**, clique em **Sincronizar**.

## Captura de leads

```bash
curl -X POST http://localhost:3000/api/leads \
  -H "Content-Type: application/json" \
  -d '{"name":"João","phone":"+5511999999999","metaCampaignId":"camp_001","metaAdId":"ad_001"}'
```
