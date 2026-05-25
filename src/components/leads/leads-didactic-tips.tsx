import { Megaphone, ImageIcon, Tag } from "lucide-react";

const tips = [
  {
    icon: Megaphone,
    title: "Campanha",
    text: "Conjunto de anúncios no Meta — é o “projeto” do tráfego (ex.: captação de leads).",
  },
  {
    icon: ImageIcon,
    title: "Anúncio / criativo",
    text: "O vídeo ou imagem que a pessoa viu antes de clicar. Mostra qual peça gerou o lead.",
  },
  {
    icon: Tag,
    title: "Origem",
    text: "Como o lead entrou: formulário Meta, site, importação das métricas ou cadastro manual.",
  },
];

export function LeadsDidacticTips() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {tips.map(({ icon: Icon, title, text }) => (
        <div
          key={title}
          className="rounded-xl border border-arco/15 bg-arco-surface/40 px-4 py-3"
        >
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-arco-light" />
            <p className="text-sm font-semibold text-white">{title}</p>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-violet-200/65">{text}</p>
        </div>
      ))}
    </div>
  );
}
