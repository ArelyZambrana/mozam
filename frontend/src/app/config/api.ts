export const API_ORIGEN = 'http://localhost:3000';
export const API_URL = `${API_ORIGEN}/api`;

export const urlImagen = (ruta: string): string => (ruta.startsWith('uploads/') ? `${API_ORIGEN}/${ruta}` : ruta);
