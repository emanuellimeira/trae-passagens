const express = require('express');
const axios = require('axios');
const { getDatabase } = require('../database/init');
const flightService = require('../services/flightService');
const router = express.Router();

// Simulação de dados de voos (em produção, integrar com APIs reais)
const mockFlightData = [
  {
    airline: 'LATAM',
    price: 450.00,
    duration: '2h 30m',
    stops: 0
  },
  {
    airline: 'Gol',
    price: 380.00,
    duration: '2h 45m',
    stops: 0
  },
  {
    airline: 'Azul',
    price: 420.00,
    duration: '3h 15m',
    stops: 1
  }
];

// Buscar voos
router.post('/search', async (req, res) => {
  try {
    const { origin, destination, departureDate, returnDate, adults = 1, children = 0, infants = 0 } = req.body;

    // Validação básica
    if (!origin || !destination || !departureDate) {
      return res.status(400).json({
        success: false,
        error: 'Origem, destino e data de partida são obrigatórios'
      });
    }

    // Usar o serviço de voos
    const searchParams = {
      origin,
      destination,
      departureDate,
      returnDate,
      adults,
      children,
      infants
    };

    const flights = await flightService.searchFlights(searchParams);

    res.json({
      success: true,
      flights,
      searchParams: {
        origin,
        destination,
        departureDate,
        returnDate,
        passengers: { adults, children, infants }
      }
    });
  } catch (error) {
    console.error('Erro na busca de voos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// Obter histórico de preços
router.get('/history', async (req, res) => {
  try {
    const { origin, destination, limit = 50 } = req.query;
    
    const history = await flightService.getPriceHistory(origin, destination, parseInt(limit));
    
    res.json({
      success: true,
      history
    });
  } catch (error) {
    console.error('Erro ao obter histórico:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

// Obter rotas populares
router.get('/popular-routes', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const routes = await flightService.getPopularRoutes(parseInt(limit));
    
    res.json({
      success: true,
      routes
    });
  } catch (error) {
    console.error('Erro ao obter rotas populares:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

module.exports = router;