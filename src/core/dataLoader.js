export async function cargarDatosJuego() {
  const rutas = {
    config: './data/config.json',
    personajes: './data/personajes.json',
    capitulos: './data/capitulos.json',
    finales: './data/finales.json'
  };

  const entradas = Object.entries(rutas);
  const respuestas = await Promise.all(
    entradas.map(async ([clave, url]) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Error cargando ${url} (${res.status})`);
      return [clave, await res.json()];
    })
  );

  return Object.fromEntries(respuestas);
}