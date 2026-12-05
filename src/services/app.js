import { cargarDatosJuego } from '../core/dataLoader.js';
import { soundFX } from '../core/soundFX.js';
import { MotorCuenca } from '../games/motorCuenca.js';

export function crearAppCañoHondo() {
  return {
    cargando: true,
    errorCarga: null,
    pantalla: 'inicio', // 'inicio' | 'escena' | 'transicion_mes' | 'resultado_preliminar' | 'entrevista' | 'final'

    motor: null,
    config: null,
    personajes: {},

    estado: {
      presupuesto: 0,
      arraigo: 0,
      respaldo: 0,
      riesgo_cuenca: 0,
      incertidumbre: 0
    },
    capituloActual: null,
    eventoActual: null,

    // Control de escena de Novela Visual
    indiceLinea: 0,
    faseEscena: 'dialogo', // 'dialogo' | 'decision' | 'reaccion'
    hablanteActivo: null,
    textoCompletoLinea: '',
    textoVisible: '',
    escribiendo: false,
    timerMaquina: null,
    alertasReaccion: [],
    imagenesFallidas: {},

    // Previsualización en vivo al pasar el cursor sobre opciones
    previewActiva: null,

    // Flujo de la Periodista (primero presentación, luego preguntas)
    fasePeriodista: 'intro', // 'intro' | 'preguntas'
    indiceIntroPeriodista: 0,
    indicePreguntaPeriodista: 0,
    respuestaActualPeriodista: '',
    respuestasPeriodista: [],

    // Accesibilidad
    escalaFuente: 100,
    temaOscuro: false,
    silenciado: false,

    async init() {
      try {
        const datos = await cargarDatosJuego();
        this.config = datos.config;
        this.personajes = datos.personajes;
        this.motor = new MotorCuenca(datos);
        this.sincronizarEscena();
        this.cargando = false;
      } catch (err) {
        this.errorCarga = 'No se pudieron cargar los datos. Abre el proyecto con Live Server o python -m http.server.';
        this.cargando = false;
      }
    },

    sincronizarEscena() {
      this.estado = { ...this.motor.estado };
      this.capituloActual = this.motor.obtenerCapituloActual();
      this.eventoActual = this.motor.obtenerEventoActual();
      this.previewActiva = null;

      if (this.eventoActual) {
        this.indiceLinea = 0;
        this.faseEscena = 'dialogo';
        this.alertasReaccion = [];
        this.cargarLineaActual();
      }
    },

    cargarLineaActual() {
      if (!this.eventoActual) return;
      const linea = this.eventoActual.dialogos[this.indiceLinea];
      if (!linea) return;

      this.hablanteActivo = linea.hablante;
      if (linea.hablante === 'gato') soundFX.miau();
      this.iniciarMaquinaEscribir(linea.texto);
    },

    iniciarMaquinaEscribir(texto) {
      if (this.timerMaquina) {
        clearInterval(this.timerMaquina);
        this.timerMaquina = null;
      }
      this.textoCompletoLinea = texto || '';
      this.textoVisible = '';
      this.escribiendo = true;
      let i = 0;

      this.timerMaquina = setInterval(() => {
        if (i < this.textoCompletoLinea.length) {
          this.textoVisible += this.textoCompletoLinea.charAt(i);
          if (i % 4 === 0) soundFX.tecla();
          i++;
        } else {
          this.completarTextoInstantaneo();
        }
      }, 18);
    },

    completarTextoInstantaneo() {
      if (this.timerMaquina) {
        clearInterval(this.timerMaquina);
        this.timerMaquina = null;
      }
      this.textoVisible = this.textoCompletoLinea;
      this.escribiendo = false;
    },

    avanzarDialogo() {
      if (this.faseEscena === 'decision') return;

      if (this.escribiendo) {
        this.completarTextoInstantaneo();
        return;
      }

      soundFX.clic();

      if (this.faseEscena === 'dialogo') {
        if (this.indiceLinea + 1 < this.eventoActual.dialogos.length) {
          this.indiceLinea++;
          this.cargarLineaActual();
        } else {
          this.faseEscena = 'decision';
        }
      } else if (this.faseEscena === 'reaccion') {
        const avance = this.motor.avanzarSiguienteAudiencia();
        this.sincronizarEscena();

        if (avance.terminado) {
          soundFX.cambioMes();
          this.pantalla = 'resultado_preliminar';
        } else if (avance.cambioDeMes) {
          soundFX.cambioMes();
          this.pantalla = 'transicion_mes';
        }
      }
    },

    abrirEntrevistaPeriodista() {
      soundFX.clic();
      delete this.imagenesFallidas['periodista'];
      this.fasePeriodista = 'intro';
      this.indiceIntroPeriodista = 0;
      this.indicePreguntaPeriodista = 0;
      this.respuestaActualPeriodista = '';
      this.respuestasPeriodista = [];
      this.hablanteActivo = 'periodista';
      this.pantalla = 'entrevista';

      const intros = this.config.intro_periodista || [];
      if (intros.length > 0) {
        this.iniciarMaquinaEscribir(intros[0]);
      } else {
        this.pasarAPreguntasPeriodista();
      }
    },

    avanzarIntroPeriodista() {
      if (this.fasePeriodista !== 'intro') return;

      if (this.escribiendo) {
        this.completarTextoInstantaneo();
        return;
      }

      soundFX.clic();
      const intros = this.config.intro_periodista || [];
      this.indiceIntroPeriodista++;

      if (this.indiceIntroPeriodista < intros.length) {
        this.iniciarMaquinaEscribir(intros[this.indiceIntroPeriodista]);
      } else {
        this.pasarAPreguntasPeriodista();
      }
    },

    pasarAPreguntasPeriodista() {
      this.fasePeriodista = 'preguntas';
      this.indicePreguntaPeriodista = 0;
      this.respuestaActualPeriodista = '';
      const preguntas = this.config.entrevista_periodista || [];
      if (preguntas.length > 0) {
        this.iniciarMaquinaEscribir(preguntas[0].pregunta);
      } else {
        this.pantalla = 'final';
      }
    },

    enviarRespuestaPeriodista() {
      if (this.escribiendo) {
        this.completarTextoInstantaneo();
        return;
      }

      const lista = this.config.entrevista_periodista || [];
      const actual = lista[this.indicePreguntaPeriodista];
      if (!actual) {
        this.pantalla = 'final';
        return;
      }

      const textoLimpio = this.respuestaActualPeriodista.trim() ||
        'Preferimos que los hechos de estos quince años hablen por nuestra gestión.';

      this.respuestasPeriodista.push({
        pregunta: actual.pregunta,
        respuesta: textoLimpio
      });

      soundFX.clic();
      this.indicePreguntaPeriodista++;
      this.respuestaActualPeriodista = '';

      if (this.indicePreguntaPeriodista < lista.length) {
        this.iniciarMaquinaEscribir(lista[this.indicePreguntaPeriodista].pregunta);
      } else {
        if (this.timerMaquina) {
          clearInterval(this.timerMaquina);
          this.timerMaquina = null;
        }
        soundFX.cambioMes();
        this.pantalla = 'final';
      }
    },

    comenzarSimulacion() {
      soundFX.clic();
      this.motor.reiniciar();
      this.sincronizarEscena();
      this.pantalla = 'escena';
    },

    previsualizar(opcion) {
      if (!this.motor || !opcion) {
        this.previewActiva = null;
        return;
      }
      this.previewActiva = this.motor.simularImpacto(opcion);
    },

    limpiarPreview() {
      this.previewActiva = null;
    },

    elegirOpcion(opcion) {
      if (!this.motor.puedePagar(opcion)) {
        soundFX.alerta();
        return;
      }

      const res = this.motor.ejecutarDecision(opcion);
      if (!res) return;

      if (res.hablanteRespuesta === 'gato') {
        soundFX.miau();
      } else if ((opcion.efectos?.presupuesto || 0) !== 0) {
        soundFX.moneda();
      } else if (res.alertas.length > 0) {
        soundFX.alerta();
      } else {
        soundFX.clic();
      }

      this.estado = { ...this.motor.estado };
      this.previewActiva = null;
      this.alertasReaccion = res.alertas;
      this.hablanteActivo = res.hablanteRespuesta;
      this.faseEscena = 'reaccion';
      this.iniciarMaquinaEscribir(res.respuesta);
    },

    continuarSiguienteMes() {
      soundFX.clic();
      this.pantalla = 'escena';
      this.cargarLineaActual();
    },

    reiniciarTodo() {
      if (this.timerMaquina) {
        clearInterval(this.timerMaquina);
        this.timerMaquina = null;
      }
      soundFX.clic();
      this.motor.reiniciar();
      this.sincronizarEscena();
      this.pantalla = 'inicio';
    },

    esHablanteActivo(idPersonaje) {
      return this.hablanteActivo === idPersonaje;
    },

    nombreHablanteActual() {
      if (this.hablanteActivo === 'narrador') return 'Crónica de la Sala';
      return this.personajes[this.hablanteActivo]?.nombre || '';
    },

    cargoHablanteActual() {
      if (this.hablanteActivo === 'narrador') return 'Observación del entorno';
      return this.personajes[this.hablanteActivo]?.cargo || '';
    },

    colorHablanteActual() {
      if (this.hablanteActivo === 'narrador') return 'var(--border-strong)';
      return this.personajes[this.hablanteActivo]?.color_acento || 'var(--border-strong)';
    },

    marcarImagenFallida(idPersonaje) {
      this.imagenesFallidas[idPersonaje] = true;
    },

    valorMostrado(idIndicador) {
      if (this.previewActiva && this.previewActiva.nuevoEstado[idIndicador] !== undefined) {
        return this.previewActiva.nuevoEstado[idIndicador];
      }
      return this.estado[idIndicador];
    },

    deltaMostrado(idIndicador) {
      if (!this.previewActiva) return 0;
      return this.previewActiva.deltas[idIndicador] || 0;
    },

    formatearValor(indicador) {
      const val = this.valorMostrado(indicador.id);
      if (indicador.tipo === 'moneda') {
        return `${this.config.juego.moneda_prefijo}${val}${this.config.juego.moneda_sufijo}`;
      }
      return `${val}%`;
    },

    ajustarFuente(delta) {
      this.escalaFuente = Math.max(90, Math.min(125, this.escalaFuente + delta));
      document.documentElement.style.fontSize = `${this.escalaFuente}%`;
      soundFX.clic();
    },

    alternarTema() {
      this.temaOscuro = !this.temaOscuro;
      document.documentElement.classList.toggle('dark', this.temaOscuro);
      soundFX.clic();
    },

    alternarSonido() {
      this.silenciado = soundFX.alternarSilencio();
    }
  };
}