export class MotorCuenca {
  constructor(datos) {
    this.config = datos.config;
    this.personajes = datos.personajes;
    this.capitulos = datos.capitulos;
    this.finales = datos.finales;
    this.reiniciar();
  }

  reiniciar() {
    this.estado = { ...this.config.estado_inicial };
    this.flags = { ...this.config.flags_iniciales };
    this.indiceCapitulo = 0;
    this.indiceEvento = 0;
    this.historial = [];
    this.terminado = false;
    this.desenlace = null;
  }

  obtenerCapituloActual() {
    return this.capitulos[this.indiceCapitulo] || null;
  }

  _cumpleCondicion(evento) {
    if (!evento.condicion_mostrar) return true;
    const { flag, operador, valor } = evento.condicion_mostrar;
    const actual = this.flags[flag];

    switch (operador) {
      case '>=': return actual >= valor;
      case '<=': return actual <= valor;
      case '>':  return actual > valor;
      case '<':  return actual < valor;
      case '==': return actual === valor;
      case '!=': return actual !== valor;
      default:   return true;
    }
  }

  obtenerEventoActual() {
    const cap = this.obtenerCapituloActual();
    if (!cap) return null;

    while (this.indiceEvento < cap.eventos.length) {
      const ev = cap.eventos[this.indiceEvento];
      if (this._cumpleCondicion(ev)) return ev;
      this.indiceEvento++;
    }
    return null;
  }

  puedePagar(opcion) {
    const costo = opcion.requiere_presupuesto || 0;
    return this.estado.presupuesto >= costo;
  }

  _limitar(valor, min, max) {
    return Math.max(min, Math.min(max, Math.round(valor)));
  }

  simularImpacto(opcion) {
    const { limites, reglas_acoplamiento } = this.config;
    const ef = opcion.efectos || {};

    let presupuesto = this._limitar(
      this.estado.presupuesto + (ef.presupuesto || 0),
      limites.presupuesto_min,
      limites.presupuesto_max
    );
    let arraigo = this._limitar(
      this.estado.arraigo + (ef.arraigo || 0),
      limites.metricas_min,
      limites.metricas_max
    );
    let respaldo = this._limitar(
      this.estado.respaldo + (ef.respaldo || 0),
      limites.metricas_min,
      limites.metricas_max
    );
    let riesgo_cuenca = this._limitar(
      this.estado.riesgo_cuenca + (ef.riesgo_cuenca || 0),
      5,
      98
    );
    let incertidumbre = this._limitar(
      this.estado.incertidumbre + (ef.incertidumbre || 0),
      3,
      30
    );

    const alertas = [];

    if (respaldo < reglas_acoplamiento.umbral_panico_bancario && (ef.respaldo || 0) < 0) {
      riesgo_cuenca = this._limitar(
        riesgo_cuenca + reglas_acoplamiento.penalizacion_cuenca_por_fuga,
        5,
        98
      );
      alertas.push(
        `Profecía autocumplida: la fuga financiera acelera el deterioro (+${reglas_acoplamiento.penalizacion_cuenca_por_fuga}% riesgo Cuenca).`
      );
    }

    if (arraigo < reglas_acoplamiento.umbral_abandono_social && (ef.arraigo || 0) < 0) {
      respaldo = this._limitar(
        respaldo - reglas_acoplamiento.penalizacion_respaldo_por_exodo,
        limites.metricas_min,
        limites.metricas_max
      );
      alertas.push(
        `Éxodo poblacional: el abandono debilita la economía local (-${reglas_acoplamiento.penalizacion_respaldo_por_exodo}% respaldo).`
      );
    }

    return {
      nuevoEstado: { presupuesto, arraigo, respaldo, riesgo_cuenca, incertidumbre },
      deltas: {
        presupuesto: presupuesto - this.estado.presupuesto,
        arraigo: arraigo - this.estado.arraigo,
        respaldo: respaldo - this.estado.respaldo,
        riesgo_cuenca: riesgo_cuenca - this.estado.riesgo_cuenca,
        incertidumbre: incertidumbre - this.estado.incertidumbre
      },
      alertas
    };
  }

  ejecutarDecision(opcion) {
    if (!this.puedePagar(opcion) || this.terminado) return null;

    const evento = this.obtenerEventoActual();
    const capitulo = this.obtenerCapituloActual();
    const { nuevoEstado, deltas, alertas } = this.simularImpacto(opcion);

    this.estado = nuevoEstado;

    if (opcion.set_flags) {
      for (const [clave, val] of Object.entries(opcion.set_flags)) {
        if (typeof val === 'number' && typeof this.flags[clave] === 'number') {
          this.flags[clave] += val;
        } else {
          this.flags[clave] = val;
        }
      }
    }

    this.historial.push({
      mes: capitulo.mes,
      decision: opcion.texto,
      deltas
    });

    return {
      hablanteRespuesta: opcion.hablante_respuesta || evento.escena_personajes[0],
      respuesta: opcion.respuesta,
      alertas
    };
  }

  avanzarSiguienteAudiencia() {
    this.indiceEvento++;
    const siguiente = this.obtenerEventoActual();
    let cambioDeMes = false;

    if (!siguiente) {
      this.indiceCapitulo++;
      this.indiceEvento = 0;
      cambioDeMes = true;

      if (!this.obtenerEventoActual()) {
        this.terminado = true;
        this.desenlace = this.generarDesenlace2053();
      }
    }

    return {
      cambioDeMes,
      terminado: this.terminado
    };
  }

  generarDesenlace2053() {
    const { arraigo, respaldo, riesgo_cuenca, incertidumbre } = this.estado;
    const ruidoModelo = (Math.random() - 0.5) * incertidumbre;
    const probRealColapso = this._limitar(riesgo_cuenca + ruidoModelo, 5, 95);

    const dadoAgua = Math.random() * 100;
    const huboCatastrofeHidrica = dadoAgua < probRealColapso;

    const indiceVitalidad = arraigo * 0.6 + respaldo * 0.4;
    const dadoSocial = Math.random() * 100;
    const comunidadSostenida = dadoSocial < indiceVitalidad;

    let clavePortada = 'futuro_incierto';
    if (!huboCatastrofeHidrica && comunidadSostenida) {
      clavePortada = 'resiliencia_viva';
    } else if (!huboCatastrofeHidrica && !comunidadSostenida) {
      clavePortada = 'territorio_vaciado';
    } else if (huboCatastrofeHidrica && comunidadSostenida) {
      clavePortada = 'creciente_sin_preparacion';
    }

    const testimonios = [];
    const tf = this.finales.testimonios_flags;

    testimonios.push(
      this.flags.datos_locales_integrados ? tf.datos_locales_integrados : tf.sin_datos_locales
    );
    if (this.flags.sabotaje_activo) testimonios.push(tf.sabotaje_activo);
    if (this.flags.criterio_parada_aplicado) testimonios.push(tf.criterio_parada_aplicado);
    if (this.flags.deuda_contratistas) testimonios.push(tf.deuda_contratistas);
    testimonios.push(tf.comodin_final);

    return {
      portada: this.finales.portadas[clavePortada],
      telemetria: {
        probabilidadMostrada: riesgo_cuenca,
        incertidumbreFinal: incertidumbre,
        indiceVitalidad: Math.round(indiceVitalidad),
        huboCatastrofeHidrica,
        comunidadSostenida
      },
      testimonios
    };
  }
}