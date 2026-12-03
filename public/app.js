// Monitor en vivo: escucha las peticiones que llegan a la API (por ejemplo,
// desde Postman) y refleja los cambios en el catálogo.

let peliculas = [];
let yaConectado = false; // para detectar cuando el servidor se reinicia

const catalogo = document.getElementById('catalogo');
const vacio = document.getElementById('vacio');
const contador = document.getElementById('contador');
const registro = document.getElementById('registro');

/* =========================================================
   Conexión con el servidor (Server-Sent Events)
   ========================================================= */
// Dirección completa de la API: así funciona igual si la página se abre desde
// Express (localhost:3000/app) o desde Live Server (127.0.0.1:5500)
const API = 'http://localhost:3000';
const fuente = new EventSource(`${API}/eventos`);

fuente.addEventListener('open', () => marcarServidor(true));
fuente.addEventListener('error', () => {
    marcarServidor(false);
    // Normalmente se reconecta solo; si el navegador cerró la conexión
    // definitivamente (CLOSED), hay que recargar la página para reintentar
    if (fuente.readyState === EventSource.CLOSED) {
        document.getElementById('textoServidor').textContent = 'Sin conexión con la API · recarga la página';
    }
});

fuente.addEventListener('message', mensaje => {
    const evento = JSON.parse(mensaje.data);

    if (evento.tipo === 'inicial') {
        if (yaConectado) {
            registrarAviso('🔄 El servidor se reinició (nodemon). Los datos en memoria volvieron a su estado inicial.');
        }
        yaConectado = true;
        peliculas = evento.peliculas;
        pintarCatalogo();
        return;
    }
    procesarPeticion(evento);
});

/* =========================================================
   Qué hacer con cada método
   ========================================================= */
function procesarPeticion(ev) {
    const id = idDeUrl(ev.url);
    const anterior = peliculas.find(p => p.id === id); // para saber el nombre al borrar
    const exito = ev.status < 400;

    registrarPeticion(ev, describir(ev, id, anterior));
    if (!exito) return;

    switch (ev.metodo) {
        case 'GET':
            actualizarLista(ev.peliculas);
            if (id) {
                efecto(id, 'get', 'Leída');
            } else {
                catalogo.querySelectorAll('.tarjeta').forEach(t => efectoEnTarjeta(t, 'get'));
            }
            break;

        case 'POST':
            actualizarLista(ev.peliculas);
            efecto(ev.respuesta?.datos?.id, 'post', 'Nueva');
            break;

        case 'PUT':
            actualizarLista(ev.peliculas);
            efecto(id, 'put', 'Actualizada');
            break;

        case 'DELETE': {
            // Primero se marca en rojo y después desaparece
            peliculas = ev.peliculas;
            const tarjeta = buscarTarjeta(id);
            if (!tarjeta) { pintarCatalogo(); break; }
            ponerEtiqueta(tarjeta, 'delete', 'Eliminada');
            tarjeta.classList.add('saliendo');
            setTimeout(pintarCatalogo, 1400);
            break;
        }
    }
}

function describir(ev, id, anterior) {
    if (ev.status >= 400) return ev.respuesta?.mensaje || 'Error';

    switch (ev.metodo) {
        case 'GET':
            return id
                ? `Se leyó «${ev.respuesta?.nombre}» (id ${id})`
                : `Se leyó la lista completa (${ev.peliculas.length} películas)`;
        case 'POST':
            return `Se agregó «${ev.respuesta?.datos?.nombre}» con id ${ev.respuesta?.datos?.id}`;
        case 'PUT':
            return `Se actualizó la película con id ${id}`;
        case 'DELETE':
            return `Se eliminó «${anterior?.nombre ?? '¿?'}» (id ${id})`;
        default:
            return '';
    }
}

/* =========================================================
   Catálogo
   ========================================================= */
function actualizarLista(lista) {
    peliculas = lista;
    pintarCatalogo();
}

function pintarCatalogo() {
    catalogo.replaceChildren(...peliculas.map(crearTarjeta));
    contador.textContent = peliculas.length;
    vacio.hidden = peliculas.length > 0;
}

function crearTarjeta(p) {
    const tarjeta = elemento('article', 'tarjeta');
    tarjeta.dataset.id = p.id;

    // Póster (o iniciales si no hay imagen o la URL falla)
    const posterVacio = elemento('div', 'poster-vacio', iniciales(p.nombre));
    if (p.imagen) {
        const img = elemento('img', 'poster');
        img.src = p.imagen;
        img.alt = `Póster de ${p.nombre}`;
        img.onerror = () => img.replaceWith(posterVacio);
        tarjeta.append(img);
    } else {
        tarjeta.append(posterVacio);
    }

    const cuerpo = elemento('div', 'tarjeta-cuerpo');
    cuerpo.append(
        elemento('span', 'tarjeta-id', `id: ${p.id}`),
        elemento('span', 'tarjeta-nombre', p.nombre || '(sin nombre)'),
        elemento('span', 'tarjeta-dato', `🎥 ${p.director || '—'}`),
        elemento('span', 'tarjeta-dato', `📅 ${p.año ?? '—'} · ⏱ ${p.duracion ?? '—'} min`),
        elemento('span', 'tarjeta-dato calificacion', `★ ${p.calificacion ?? '—'}`)
    );
    tarjeta.append(cuerpo);
    return tarjeta;
}

/* =========================================================
   Efectos visuales
   ========================================================= */
function efecto(id, metodo, texto) {
    const tarjeta = buscarTarjeta(id);
    if (!tarjeta) return;
    ponerEtiqueta(tarjeta, metodo, texto);
    efectoEnTarjeta(tarjeta, metodo);
    tarjeta.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function efectoEnTarjeta(tarjeta, metodo) {
    tarjeta.classList.add(`efecto-${metodo}`);
    setTimeout(() => tarjeta.classList.remove(`efecto-${metodo}`), 2500);
}

function ponerEtiqueta(tarjeta, metodo, texto) {
    tarjeta.querySelector('.etiqueta')?.remove();
    const etiqueta = elemento('span', `etiqueta etiqueta-${metodo}`, texto);
    tarjeta.append(etiqueta);
    setTimeout(() => etiqueta.remove(), 2500);
}

function buscarTarjeta(id) {
    return id == null ? null : catalogo.querySelector(`[data-id="${id}"]`);
}

/* =========================================================
   Registro de peticiones recibidas
   ========================================================= */
function registrarPeticion(ev, descripcion) {
    const item = elemento('li', `peticion ${ev.metodo}`);

    const linea = elemento('div', 'peticion-linea');
    linea.append(
        elemento('span', `metodo metodo-${ev.metodo.toLowerCase()}`, ev.metodo),
        elemento('span', 'peticion-url', ev.url),
        elemento('span', `status status-${String(ev.status)[0]}`, String(ev.status))
    );

    const hora = new Date().toLocaleTimeString('es-MX');
    item.append(
        linea,
        elemento('div', 'peticion-descripcion', descripcion),
        elemento('div', 'peticion-meta', `${hora} · desde ${nombreCliente(ev.cliente)} · ${textoStatus(ev.status)}`)
    );

    if (ev.metodo === 'POST' || ev.metodo === 'PUT') {
        item.append(bloqueJson('Body enviado (req.body)', ev.body, false));
    }
    item.append(bloqueJson('Respuesta del servidor', ev.respuesta, false));

    registro.prepend(item);
}

function registrarAviso(texto) {
    registro.prepend(elemento('li', 'peticion aviso-servidor', texto));
}

function bloqueJson(titulo, objeto, abierto) {
    const detalles = elemento('details');
    detalles.open = abierto;
    detalles.append(
        elemento('summary', '', titulo),
        elemento('pre', '', JSON.stringify(objeto ?? null, null, 2))
    );
    return detalles;
}

document.getElementById('botonLimpiar').addEventListener('click', () => registro.replaceChildren());

/* =========================================================
   Utilidades
   ========================================================= */
function idDeUrl(url) {
    const coincidencia = url.match(/^\/peliculas\/(\d+)/);
    return coincidencia ? Number(coincidencia[1]) : null;
}

function nombreCliente(agente) {
    if (agente.includes('PostmanRuntime')) return 'Postman';
    if (agente.includes('Mozilla')) return 'navegador';
    return agente.split('/')[0] || 'desconocido';
}

function textoStatus(status) {
    const textos = { 200: 'OK', 201: 'Created', 400: 'Bad Request', 404: 'Not Found', 500: 'Internal Server Error' };
    return textos[status] || '';
}

function elemento(etiqueta, clases = '', texto) {
    const el = document.createElement(etiqueta);
    if (clases) el.className = clases;
    if (texto !== undefined) el.textContent = texto;
    return el;
}

function iniciales(nombre = '') {
    return String(nombre).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
}

function marcarServidor(conectado) {
    const estado = document.getElementById('estadoServidor');
    estado.classList.toggle('ok', conectado);
    estado.classList.toggle('error', !conectado);
    document.getElementById('textoServidor').textContent = conectado
        ? 'En vivo · localhost:3000'
        : 'Servidor desconectado (reintentando…)';
}
