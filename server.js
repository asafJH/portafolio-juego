const express = require('express');
const path = require('path');
const fs = require('fs'); // Módulo para manejar archivos

const app = express();
const PORT = 3000;
const SCORES_FILE = path.join(__dirname, 'scores.json');

// Middleware para entender JSON y servir archivos estáticos
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- API ENDPOINTS ---

// GET /scores -> Devuelve todas las puntuaciones
app.get('/scores', (req, res) => {
    fs.readFile(SCORES_FILE, 'utf8', (err, data) => {
        if (err) {
            // Si el archivo no existe, devuelve un array vacío
            if (err.code === 'ENOENT') return res.json([]); 
            return res.status(500).send('Error al leer las puntuaciones');
        }
        res.json(JSON.parse(data));
    });
});

// POST /scores -> Guarda una nueva puntuación
app.post('/scores', (req, res) => {
    const newScore = req.body;
    fs.readFile(SCORES_FILE, 'utf8', (err, data) => {
        let scores = [];
        if (!err) {
            scores = JSON.parse(data);
        }
        scores.push(newScore);
        
        fs.writeFile(SCORES_FILE, JSON.stringify(scores, null, 2), (writeErr) => {
            if (writeErr) return res.status(500).send('Error al guardar la puntuación');
            res.status(201).json(newScore);
        });
    });
});

// Inicia el servidor
app.listen(PORT, () => {
    console.log(`¡Servidor corriendo en http://localhost:${PORT}`);
    console.log('Tu juego principal está en: http://localhost:3000/juego_tiburon/dino.html');
});