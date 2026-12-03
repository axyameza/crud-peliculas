// URL de la API de Peliculas
const apiURL = 'https://crud-peliculas-liard.vercel.app/peliculas';

// Cada cuántos milisegundos se revisa si hubo cambios (por ejemplo, desde Postman)
const INTERVALO = 5000;

// Última lista mostrada, para redibujar solo cuando algo cambia
let ultimaLista = '';


// Hace la petición, la muestra en el panel y devuelve el JSON.
// Si la API responde con un error (404, 500...) lanza una excepción.
async function peticion(metodo, url, cuerpo, silenciosa = false) {
    const opciones = { method: metodo };

    if (cuerpo !== undefined) {
        opciones.headers = { 'Content-Type': 'application/json' };
        opciones.body = JSON.stringify(cuerpo);
    }

    let res;
    try {
        res = await fetch(url, opciones);
    } catch (error) {
        marcarServidor(false);
        if (!silenciosa) registrarPeticion(metodo, url, 0, cuerpo, { error: error.message });
        throw new Error('No se pudo conectar con la API');
    }

    const data = await res.json().catch(() => null);
    marcarServidor(res.ok || res.status === 404);
    if (!silenciosa) registrarPeticion(metodo, url, res.status, cuerpo, data);

    if (!res.ok) throw new Error(data?.mensaje || `La API respondió con el código ${res.status}`);
    return data;
}


// Metodo GET para obtener peliculas de la API
async function obtenerPeliculas(silenciosa = false) {
    try {
        const data = await peticion('GET', apiURL, undefined, silenciosa);

        const lista = JSON.stringify(data.datos);
        if (lista === ultimaLista) return;
        ultimaLista = lista;

        document.getElementById('peliculas').replaceChildren(...data.datos.map(crearTarjeta));
        document.getElementById('contador').textContent = data.datos.length;
        document.getElementById('vacio').hidden = data.datos.length > 0;

    } catch (error) {
        // En la revisión automática no se muestran alertas
        if (!silenciosa) alert(`Error al obtener las películas: ${error.message}`);
        console.error(error);
    }
}


// Metodo POST/PUT para crear o actualizar peliculas de la API
async function guardarPelicula() {

    const id = document.getElementById('peliculaId').value;

    const nombre = document.getElementById('nombre').value.trim();
    const director = document.getElementById('director').value.trim();
    const duracion = parseInt(document.getElementById('duracion').value);
    const año = parseInt(document.getElementById('año').value);
    const calificacion = parseFloat(document.getElementById('calificacion').value);
    const imagen = document.getElementById('imagen').value.trim();

    if (!nombre || !director || isNaN(duracion) || isNaN(año) || isNaN(calificacion) || !imagen) {
        alert("Completa todos los campos correctamente.");
        return;
    }

    const boton = document.getElementById('btnGuardar');
    boton.disabled = true; // evita guardar dos veces con doble clic

    try {
        const data = await peticion(
            id ? 'PUT' : 'POST',
            id ? `${apiURL}/${id}` : apiURL,
            { nombre, director, duracion, año, calificacion, imagen }
        );

        limpiarCampos();
        await obtenerPeliculas();
        efecto(data.datos.id, id ? 'put' : 'post', id ? 'Actualizada' : 'Nueva');

    } catch (error) {
        alert(`Error al guardar película: ${error.message}`);
        console.error(error);
    } finally {
        boton.disabled = false;
    }
}


// Metodo para eliminar peliculas de la API
async function eliminarPelicula(id) {

    if (!confirm("¿Estás seguro de eliminar esta película?")) return;

    try {
        await peticion('DELETE', `${apiURL}/${id}`);

        // Si se estaba editando esa película, se vacía el formulario
        if (document.getElementById('peliculaId').value === String(id)) limpiarCampos();

        obtenerPeliculas();

    } catch (error) {
        alert(`Error al eliminar película: ${error.message}`);
        console.error(error);
    }
}


// Metodo para consultar peliculas por ID para la actualizacion
async function actualizarPelicula(id) {
    try {
        const pelicula = await peticion('GET', `${apiURL}/${id}`);

        document.getElementById('peliculaId').value = pelicula.id;
        document.getElementById('nombre').value = pelicula.nombre ?? '';
        document.getElementById('director').value = pelicula.director ?? '';
        document.getElementById('duracion').value = pelicula.duracion ?? '';
        document.getElementById('año').value = pelicula.año ?? '';
        document.getElementById('calificacion').value = pelicula.calificacion ?? '';
        document.getElementById('imagen').value = pelicula.imagen ?? '';

        document.getElementById('tituloFormulario').textContent = `Editar película #${pelicula.id}`;
        document.getElementById('btnGuardar').textContent = 'Guardar cambios';
        document.getElementById('btnCancelar').style.display = 'inline-block';

        efecto(id, 'get', 'Leída');
        window.scrollTo(0, 0);

    } catch (error) {
        alert(`Error al cargar película: ${error.message}`);
        console.error(error);
    }
}


// Metodo para limpiar el formulario
function limpiarCampos() {

    document.getElementById('peliculaId').value = '';

    document.getElementById('nombre').value = '';
    document.getElementById('director').value = '';
    document.getElementById('duracion').value = '';
    document.getElementById('año').value = '';
    document.getElementById('calificacion').value = '';
    document.getElementById('imagen').value = '';

    document.getElementById('tituloFormulario').textContent = 'Agregar película';
    document.getElementById('btnGuardar').textContent = 'Crear Película';
    document.getElementById('btnCancelar').style.display = 'none';
}


// Crea la tarjeta de una pelicula. Se usa textContent en lugar de innerHTML
// para que los datos de la API nunca se ejecuten como codigo HTML
function crearTarjeta(pelicula) {
    const tarjeta = elemento('article', 'tarjeta');
    tarjeta.dataset.id = pelicula.id;

    // Si no hay imagen, o la URL falla, se muestra la inicial
    const sinPoster = elemento('div', 'poster-vacio', String(pelicula.nombre || '?')[0].toUpperCase());
    if (pelicula.imagen) {
        const img = elemento('img', 'poster');
        img.alt = `Póster de ${pelicula.nombre}`;
        img.onerror = () => img.replaceWith(sinPoster);
        img.src = pelicula.imagen;
        tarjeta.append(img);
    } else {
        tarjeta.append(sinPoster);
    }

    const cuerpo = elemento('div', 'tarjeta-cuerpo');
    cuerpo.append(
        elemento('span', 'tarjeta-id', `id: ${pelicula.id}`),
        elemento('span', 'tarjeta-nombre', pelicula.nombre || '(sin nombre)'),
        elemento('span', 'tarjeta-dato', `Director: ${pelicula.director || '—'}`),
        elemento('span', 'tarjeta-dato', `Año: ${pelicula.año ?? '—'}`),
        elemento('span', 'tarjeta-dato', `Duración: ${pelicula.duracion ?? '—'} min`),
        elemento('span', 'tarjeta-dato calificacion', `★ ${pelicula.calificacion ?? '—'}`)
    );

    const botones = elemento('div', 'card-buttons');
    const btnActualizar = elemento('button', 'boton boton-put', 'Actualizar');
    const btnEliminar = elemento('button', 'boton boton-delete', 'Eliminar');
    btnActualizar.type = btnEliminar.type = 'button';
    btnActualizar.onclick = () => actualizarPelicula(pelicula.id);
    btnEliminar.onclick = () => eliminarPelicula(pelicula.id);
    botones.append(btnActualizar, btnEliminar);

    tarjeta.append(cuerpo, botones);
    return tarjeta;
}


// Muestra una peticion en el panel derecho
function registrarPeticion(metodo, url, status, cuerpo, respuesta) {
    const item = elemento('li', `peticion ${metodo}`);

    const linea = elemento('div', 'peticion-linea');
    linea.append(
        elemento('span', `metodo metodo-${metodo.toLowerCase()}`, metodo),
        elemento('span', 'peticion-url', new URL(url).pathname),
        elemento('span', `status status-${status ? String(status)[0] : 5}`, status || 'SIN CONEXIÓN')
    );

    item.append(linea, elemento('div', 'peticion-meta', new Date().toLocaleTimeString('es-MX')));
    if (cuerpo !== undefined) item.append(bloqueJson('Body enviado', cuerpo));
    item.append(bloqueJson('Respuesta del servidor', respuesta));

    document.getElementById('registro').prepend(item);
}

function bloqueJson(titulo, objeto) {
    const detalles = elemento('details');
    detalles.append(
        elemento('summary', '', titulo),
        elemento('pre', '', JSON.stringify(objeto, null, 2))
    );
    return detalles;
}


// Resalta una tarjeta con el color del metodo
function efecto(id, metodo, texto) {
    const tarjeta = document.querySelector(`.tarjeta[data-id="${id}"]`);
    if (!tarjeta) return;

    const etiqueta = elemento('span', `etiqueta etiqueta-${metodo}`, texto);
    tarjeta.classList.add(`efecto-${metodo}`);
    tarjeta.append(etiqueta);

    setTimeout(() => {
        tarjeta.classList.remove(`efecto-${metodo}`);
        etiqueta.remove();
    }, 2500);
}


// Indicador de conexion del encabezado
function marcarServidor(conectado) {
    const estado = document.getElementById('estadoServidor');
    estado.classList.toggle('ok', conectado);
    estado.classList.toggle('error', !conectado);
    document.getElementById('textoServidor').textContent = conectado
        ? `Conectado · ${new URL(apiURL).host}`
        : 'Sin conexión con la API';
}


// Crea un elemento HTML con sus clases y su texto
function elemento(etiqueta, clases = '', texto) {
    const el = document.createElement(etiqueta);
    el.className = clases;
    if (texto !== undefined) el.textContent = texto;
    return el;
}


// Eventos del formulario y del panel
document.getElementById('formulario').addEventListener('submit', evento => {
    evento.preventDefault();
    guardarPelicula();
});
document.getElementById('btnCancelar').addEventListener('click', limpiarCampos);
document.getElementById('botonLimpiar').addEventListener('click', () => {
    document.getElementById('registro').replaceChildren();
});


// Metodo para obtener peliculas al iniciar la aplicacion
obtenerPeliculas();

// Revisa si hubo cambios hechos fuera de la pagina (solo con la pestaña visible)
setInterval(() => {
    if (!document.hidden) obtenerPeliculas(true);
}, INTERVALO);
