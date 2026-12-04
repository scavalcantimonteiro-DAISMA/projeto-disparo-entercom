/**
 * Normaliza número de telefone brasileiro para o padrão WhatsApp (55 + DDD + 9 + número)
 */
export function normalizarTelefoneWhatsApp(telefoneRaw: string): string {
  if (!telefoneRaw) return "";
  let digits = String(telefoneRaw).replace(/\D/g, "");
  if (!digits) return "";

  // Remove zeros à esquerda (ex: 084999998888)
  digits = digits.replace(/^0+/, "");

  // Se já começar com 55 e tiver tamanho válido (12 ou 13 dígitos)
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    const sem55 = digits.slice(2);
    if (sem55.length === 10 && /^[1-9]{2}[6-9]/.test(sem55)) {
      const ddd = sem55.slice(0, 2);
      const numero = sem55.slice(2);
      return `55${ddd}9${numero}`;
    }
    return digits;
  }

  // DDD + 8 dígitos (10 dígitos)
  if (digits.length === 10) {
    const ddd = digits.slice(0, 2);
    const numero = digits.slice(2);
    if (/^[6-9]/.test(numero)) {
      return `55${ddd}9${numero}`;
    }
    return `55${digits}`;
  }

  // DDD + 9 dígitos (11 dígitos)
  if (digits.length === 11) {
    return `55${digits}`;
  }

  // Número inválido (curto ou longo demais)
  return "";
}

export function formatarTelefoneExibicao(normalizado: string): string {
  if (!normalizado) return "";
  const d = normalizado.replace(/\D/g, "");
  if (d.startsWith("55") && d.length === 13) {
    return `+55 (${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  }
  if (d.startsWith("55") && d.length === 12) {
    return `+55 (${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  }
  return normalizado;
}
