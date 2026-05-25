const STATUS_PT: Record<string, string> = {
  NEW: "Novo",
  CONTACTED: "Contatado",
  QUALIFIED: "Qualificado",
  APPOINTMENT: "Agendado",
  SHOWED: "Compareceu",
  WON: "Ganho",
  LOST: "Perdido",
};

export function leadStatusLabel(status: string): string {
  return STATUS_PT[status] ?? status;
}
