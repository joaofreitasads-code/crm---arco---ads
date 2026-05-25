import "dotenv/config";
import { checkMetaLeadsPermissions, syncMetaLeads } from "../src/lib/meta-leads";
import { getMetaConfig } from "../src/lib/meta-ads";
import { prisma } from "../src/lib/db";

async function main() {
  const config = getMetaConfig();
  if (!config) {
    console.error("Meta não configurado");
    process.exit(1);
  }

  console.log("Conta:", config.adAccountId);
  const perm = await checkMetaLeadsPermissions(config);
  console.log("Permissões:", perm);

  const res = await fetch("http://localhost:3000/api/meta/sync", {
    method: "POST",
  }).catch(() => null);

  if (res?.ok) {
    console.log("Sync HTTP:", await res.json());
  } else {
    console.log("Servidor local off — sync só de leads via script...");
    const leadResult = await syncMetaLeads(config);
    console.log("Leads:", leadResult);
  }

  const counts = await prisma.lead.groupBy({
    by: ["source"],
    _count: true,
  });
  console.log("Leads no banco por origem:", counts);

  const sample = await prisma.lead.findMany({
    take: 3,
    orderBy: { createdAt: "desc" },
    include: {
      campaign: { select: { name: true } },
      creative: { select: { name: true } },
    },
  });
  console.log("Últimos leads:", JSON.stringify(sample, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
