import "dotenv/config";
import { prisma } from "../src/lib/db";
import { getMetaConfig } from "../src/lib/meta-ads";

async function main() {
  if (getMetaConfig()) {
    console.log(
      "Meta Ads configurado no .env — seed de campanhas demo ignorado. Use Sincronizar no CRM."
    );
    return;
  }

  await prisma.alert.deleteMany();
  await prisma.accountMetrics.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.creative.deleteMany();
  await prisma.adSet.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.metaConnection.deleteMany();

  console.log(
    "Sem Meta configurado. Rode npm run db:seed apenas para ambiente local vazio."
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
