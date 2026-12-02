export const bs = (n: number): string => `${n.toLocaleString('es-BO')} Bs`;

export const fecha = (iso: string): string =>
  new Date(iso).toLocaleString('es-BO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export const diaCorto = (dia: string): string => {
  const [, mes, d] = dia.split('-');
  return `${d}/${mes}`;
};
