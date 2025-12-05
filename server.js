// Simple Express server that forwards chat prompts to OpenAI
// Usage: set environment variable OPENAI_API_KEY and run `node server.js`
// This is a sample - adapt to your environment for security and production settings.

const express = require('express');
const fetch = require('node-fetch');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname)));

// Load cars from file (cars.json) - fallback to hard-coded if missing
const carsFile = path.join(__dirname, 'cars.json');
let cars = [];
try { cars = JSON.parse(fs.readFileSync(carsFile, 'utf8')); } catch (err) {
  cars = [
    { name: 'Sedán Estelar', price: '$9,999', features: ['Eficiente', '5 plazas', 'A/C'], image: 'images/car1.jpg' },
    { name: 'SUV Nova', price: '$18,990', features: ['SUV', '7 plazas', 'Bluetooth'], image: 'images/car2.jpg' },
    { name: 'Deportivo Rápido', price: '$27,500', features: ['Deportivo', '2 plazas', 'Turbo'], image: 'images/car3.jpg' }
  ];
}

function saveCars() {
  try { fs.writeFileSync(carsFile, JSON.stringify(cars, null, 2)); return true; } catch (e) { console.error('Error saving cars', e); return false; }
}

// If OpenAI is not configured, we use local fallback
async function localAnswer(prompt){
  // simple rules: find if the prompt mentions price, features, models
  const text = (prompt || '').toLowerCase();
  for(const car of cars){
    if (text.includes(car.name.toLowerCase()) || text.includes(car.name.split(' ')[0].toLowerCase())){
      return `Modelo: ${car.name}. Precio: ${car.price}. Características: ${car.features.join(', ')}.`;
    }
  }
  if (text.includes('modelo') || text.includes('modelos')) return `Ofrecemos los siguientes modelos: ${cars.map(c => c.name).join(', ')}.`;
  if (text.includes('características') || text.includes('features')) return `Nuestros modelos tienen diversas características. Dime el modelo que te interesa para más detalles.`;
  if (text.includes('precio') || text.includes('cuesta')) return `Nuestros precios comienzan desde ${cars[0].price}. Para información exacta, dime el modelo.`;
  if (text.includes('recommiendame') || text.includes('necesito')) return `Dime si prefieres ahorro, potencia o espacio y te recomendaré un modelo.`;
  return `Lo siento, sólo puedo responder preguntas relacionadas con autos y nuestra oferta. Por favor pregunta sobre modelos, precios o características.`;
}

app.post('/api/chat', async (req, res) => {
  try {
    const prompt = req.body.prompt || '';
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      // fallback to simple local answers when OpenAI key not present
      const answer = await localAnswer(prompt);
      return res.json({answer});
    }
    // Simple call to OpenAI completion - adapt depending on the model and your API version
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{role: 'user', content: prompt}],
      })
    });
    if (!response.ok) {
      const errorText = await response.text();
      return res.status(500).json({error: errorText});
    }
    const json = await response.json();
    const answer = json?.choices?.[0]?.message?.content || 'No hay respuesta';
    res.json({answer});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Admin API: CRUD for cars
app.get('/api/cars', (req, res) => res.json(cars));
app.post('/api/cars', (req, res) => {
  const item = req.body; if (!item || !item.name) return res.status(400).json({error: 'invalid'});
  cars.push(item); saveCars(); io.emit('cars-updated', cars); res.json({ok:true});
});
app.put('/api/cars/:id', (req, res) => {
  const id = parseInt(req.params.id); if (isNaN(id) || !cars[id]) return res.status(404).json({error:'notfound'});
  cars[id] = req.body; saveCars(); io.emit('cars-updated', cars); res.json({ok:true});
});
app.delete('/api/cars/:id', (req, res) => {
  const id = parseInt(req.params.id); if (isNaN(id) || !cars[id]) return res.status(404).json({error:'notfound'});
  cars.splice(id, 1); saveCars(); io.emit('cars-updated', cars); res.json({ok:true});
});

// Serve a minimal admin page for managing cars
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

// Socket.IO real-time handler
io.on('connection', (socket) => {
  console.log('client connected', socket.id);
  // emit current cars on connect
  socket.emit('cars-updated', cars);
  socket.on('message', async (payload) => {
    const prompt = payload?.prompt || '';
    // If openai key -> call API, otherwise localAnswer
    const key = process.env.OPENAI_API_KEY;
    let messages = [];
    // Always instruct the model to only respond about cars
      if (key) {
      try {
          // Stream response from OpenAI and emit token chunks in real time
          const streamRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
            body: JSON.stringify({
              model: 'gpt-3.5-turbo',
              messages: [
                { role: 'system', content: 'Eres un asistente que solo puede responder preguntas acerca de autos, modelos, precios y características. Si la pregunta está fuera del tema, responde "Lo siento, solo puedo responder sobre autos".' },
                { role: 'user', content: prompt }
              ],
              temperature: 0.2,
              stream: true
            }),
            // important: prevent automatic buffering
          });
          if (!streamRes.ok) {
            const j = await streamRes.json();
            const answer = j?.error?.message || 'No hay respuesta';
            socket.emit('response', { answer });
            return;
          }
          // parse the event stream
          const reader = streamRes.body;
          let full = '';
          reader.on('data', (chunk) => {
            try {
              const lines = chunk.toString('utf8').split('\n').filter(l => l.trim());
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.replace(/^data:\s*/, '');
                  if (data === '[DONE]') { socket.emit('response-done'); continue; }
                  try {
                    const parsed = JSON.parse(data);
                    const delta = parsed.choices?.[0]?.delta?.content || '';
                    if (delta) { full += delta; socket.emit('response-stream', { chunk: delta }); }
                  } catch (e) {
                    // ignore non-json
                  }
                }
              }
            } catch (err) {
              console.error('stream parse error', err);
            }
          });
          reader.on('end', () => { socket.emit('response', { answer: full }); });
      } catch (err) {
        const answer = await localAnswer(prompt);
        socket.emit('response', {answer});
      }
      } else {
        const answer = await localAnswer(prompt);
        socket.emit('response', {answer});
      }
  });
  socket.on('disconnect', () => console.log('client disconnected', socket.id));
});

server.listen(PORT, () => console.log(`Server started on http://localhost:${PORT}`));
