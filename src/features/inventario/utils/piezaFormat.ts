export function formatearTiempo(horas: number): string {
  if (!Number.isFinite(horas) || horas <= 0) return "—";
  const totalMin = Math.round(horas * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function formatearGramos(g: number): string {
  if (!Number.isFinite(g) || g <= 0) return "—";
  return `${Number.isInteger(g) ? g : g.toFixed(1)} g`;
}

export function nombreImpresora(
  marca: string | null,
  modelo: string | null,
): string {
  if (!modelo) return "—";
  return marca && marca !== "—" ? `${marca} ${modelo}` : modelo;
}

export function nombreMaterial(
  tipo: string | null,
  color: string | null,
  marca: string | null,
): string {
  if (!tipo) return "—";
  const partes = [tipo];
  if (color && color !== "—") partes.push(color);
  if (marca && marca !== "—") partes.push(marca);
  return partes.join(" · ");
}