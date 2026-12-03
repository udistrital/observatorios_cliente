export const crearLimitadorConcurrencia = (maximo = 4) => {
  const limite = Math.max(1, Number(maximo) || 1);
  const cola = [];
  let tareasActivas = 0;

  const ejecutarSiguiente = () => {
    if (tareasActivas >= limite || cola.length === 0) {
      return;
    }

    const siguiente = cola.shift();
    tareasActivas += 1;

    Promise.resolve()
      .then(siguiente.tarea)
      .then(siguiente.resolve, siguiente.reject)
      .finally(() => {
        tareasActivas -= 1;
        ejecutarSiguiente();
      });
  };

  return (tarea) => {
    return new Promise((resolve, reject) => {
      cola.push({ tarea, resolve, reject });
      ejecutarSiguiente();
    });
  };
};

export const ejecutarConsultaEvidencias = crearLimitadorConcurrencia(4);
