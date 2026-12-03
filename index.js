const express = require('express');
const path = require('path');
const app = express();

//CORS: permite usar la API desde otros sitios (por ejemplo, Live Server)
app.use((req, res, next) => {
    res.set({
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    //Antes de un POST, PUT o DELETE el navegador pregunta con OPTIONS
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

//Middleware para recibir JSON
app.use(express.json());

//Interfaz gráfica del CRUD (carpeta public) -> / (también en /app)
app.use(express.static(path.join(__dirname, 'public')));
app.use('/app', express.static(path.join(__dirname, 'public')));

//ID
let siguienteId = 3;

//Arreglo de películas
let peliculas = [
    {
        id: 1,
        nombre: 'Interestelar',
        director: 'Christopher Nolan',
        duracion: 169,
        imagen: 'https://m.media-amazon.com/images/M/MV5BYzdjMDAxZGItMjI2My00ODA1LTlkNzItOWFjMDU5ZDJlYWY3XkEyXkFqcGc@._V1_FMjpg_UY3600_.jpg',
        año: 2024,
        calificacion: 8.7
    },
    {
        id: 2,
        nombre: 'Inception',
        director: 'Cristopher Nolan',
        duracion: 148,
        imagen: 'https://m.media-amazon.com/images/M/MV5BZjhkNjM0ZTMtNGM5MC00ZTQ3LTk3YmYtZTkzYzdiNWE0ZTA2XkEyXkFqcGc@._V1_FMjpg_UY3300_.jpg',
        año: '2010',
        calificacion: '8.8',
    }
];

//READ - Mensaje de bienvenida (la raíz "/" muestra la interfaz)
app.get('/api', (req, res) => {
    res.status(200).json({
        mensaje: 'Bienvenido API de Peliculas'
    });
});

//READ - Obtener todas las peliculas
app.get('/peliculas', (req, res) => {
    res.status(200).json({
        mensaje: 'Lista de películas',
        datos: peliculas
    });
});

//READ - Obtener una película por ID
app.get('/peliculas/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const pelicula = peliculas.find(p => p.id === id);

    if (!pelicula) {
        return res.status(404).json({
            mensaje: 'Pelicula no encontrada'
        });
    }

    res.status(200).json(pelicula);
});

//CREATE - Agregar una película
app.post('/peliculas', (req, res) => {
    const nuevaPelicula = {
        id: siguienteId++,
        nombre: req.body.nombre,
        director: req.body.director,
        duracion: req.body.duracion,
        imagen: req.body.imagen,
        año: req.body.año,
        calificacion: req.body.calificacion
    };

    peliculas.push(nuevaPelicula);

    res.status(201).json({
        mensaje: 'Pelicula agregada correctamente',
        datos: nuevaPelicula
    });
});

//UPDATE - Modificar una película
app.put('/peliculas/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const pelicula = peliculas.find(p => p.id === id);

    if (!pelicula) {
        return res.status(404).json({
            mensaje: 'Pelicula no encontrada'
        });
    }

    pelicula.nombre = req.body.nombre;
    pelicula.director = req.body.director;
    pelicula.duracion = req.body.duracion;
    pelicula.imagen = req.body.imagen;
    pelicula.año = req.body.año;
    pelicula.calificacion = req.body.calificacion;

    res.status(200).json({
        mensaje: 'Pelicula actualizada correctamente',
        datos: pelicula
    });
});

//DELETE - Eliminar una pelicula
app.delete('/peliculas/:id', (req, res) => {
    const id = parseInt(req.params.id);

    const indice = peliculas.findIndex(p => p.id === id);

    if (indice === -1) {
        return res.status(404).json({
            mensaje: 'Pelicula no encontrada'
        });
    }

    peliculas.splice(indice, 1);

    res.status(200).json({
        mensaje: 'Pelicula eliminada correctamente'
    });
});

//Iniciar servidor
app.listen(3000, () => {
    console.log('Servidor corriendo en http://localhost:3000')
})