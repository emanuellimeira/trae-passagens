const axios = require('axios')
const db = require('../database/init')

class FlightService {
  constructor() {
    this.amadeus = {
      clientId: process.env.AMADEUS_CLIENT_ID,
      clientSecret: process.env.AMADEUS_CLIENT_SECRET,
      baseUrl: 'https://test.api.amadeus.com/v2',
      accessToken: null,
      tokenExpiry: null
    }

    this.skyscanner = {
      apiKey: process.env.SKYSCANNER_API_KEY,
      baseUrl: 'https://partners.api.skyscanner.net/apiservices'
    }
  }

  // Autenticação Amadeus
  async authenticateAmadeus() {
    try {
      if (this.amadeus.accessToken && this.amadeus.tokenExpiry > Date.now()) {
        return this.amadeus.accessToken
      }

      const response = await axios.post('https://test.api.amadeus.com/v1/security/oauth2/token', {
        grant_type: 'client_credentials',
        client_id: this.amadeus.clientId,
        client_secret: this.amadeus.clientSecret
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      })

      this.amadeus.accessToken = response.data.access_token
      this.amadeus.tokenExpiry = Date.now() + (response.data.expires_in * 1000)
      
      return this.amadeus.accessToken
    } catch (error) {
      console.error('Erro na autenticação Amadeus:', error.message)
      return null
    }
  }

  // Buscar voos via Amadeus
  async searchFlightsAmadeus(searchParams) {
    try {
      const token = await this.authenticateAmadeus()
      if (!token) {
        throw new Error('Falha na autenticação Amadeus')
      }

      const { origin, destination, departureDate, returnDate, adults = 1, children = 0, infants = 0 } = searchParams

      const params = {
        originLocationCode: origin,
        destinationLocationCode: destination,
        departureDate,
        adults,
        children,
        infants,
        currencyCode: 'BRL',
        max: 20
      }

      if (returnDate) {
        params.returnDate = returnDate
      }

      const response = await axios.get(`${this.amadeus.baseUrl}/shopping/flight-offers`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params
      })

      return this.formatAmadeusResponse(response.data)
    } catch (error) {
      console.error('Erro na busca Amadeus:', error.message)
      return this.getMockFlights(searchParams)
    }
  }

  // Buscar voos via Skyscanner
  async searchFlightsSkyscanner(searchParams) {
    try {
      if (!this.skyscanner.apiKey) {
        throw new Error('API Key Skyscanner não configurada')
      }

      const { origin, destination, departureDate, returnDate } = searchParams

      const response = await axios.get(`${this.skyscanner.baseUrl}/browsequotes/v1.0/BR/BRL/en-US/${origin}/${destination}/${departureDate}`, {
        headers: {
          'X-RapidAPI-Key': this.skyscanner.apiKey,
          'X-RapidAPI-Host': 'skyscanner-skyscanner-flight-search-v1.p.rapidapi.com'
        },
        params: {
          inboundpartialdate: returnDate || undefined
        }
      })

      return this.formatSkyscannerResponse(response.data)
    } catch (error) {
      console.error('Erro na busca Skyscanner:', error.message)
      return this.getMockFlights(searchParams)
    }
  }

  // Buscar voos (método principal)
  async searchFlights(searchParams) {
    try {
      // Salvar busca no histórico
      await this.saveSearchHistory(searchParams)

      // Tentar múltiplas APIs
      let flights = []

      // Tentar Amadeus primeiro
      try {
        const amadeusFlights = await this.searchFlightsAmadeus(searchParams)
        flights = flights.concat(amadeusFlights)
      } catch (error) {
        console.log('Amadeus indisponível, tentando Skyscanner...')
      }

      // Se Amadeus falhar, tentar Skyscanner
      if (flights.length === 0) {
        try {
          const skyscannerFlights = await this.searchFlightsSkyscanner(searchParams)
          flights = flights.concat(skyscannerFlights)
        } catch (error) {
          console.log('Skyscanner indisponível, usando dados mock...')
        }
      }

      // Se todas as APIs falharem, usar dados mock
      if (flights.length === 0) {
        flights = this.getMockFlights(searchParams)
      }

      // Ordenar por preço
      flights.sort((a, b) => a.price - b.price)

      // Salvar preços no histórico
      await this.savePriceHistory(flights, searchParams)

      return flights
    } catch (error) {
      console.error('Erro na busca de voos:', error)
      return this.getMockFlights(searchParams)
    }
  }

  // Formatar resposta Amadeus
  formatAmadeusResponse(data) {
    if (!data.data || !Array.isArray(data.data)) {
      return []
    }

    return data.data.map(offer => {
      const itinerary = offer.itineraries[0]
      const segment = itinerary.segments[0]
      const price = parseFloat(offer.price.total)

      return {
        id: offer.id,
        airline: segment.carrierCode,
        flightNumber: `${segment.carrierCode}${segment.number}`,
        origin: segment.departure.iataCode,
        destination: segment.arrival.iataCode,
        departureTime: segment.departure.at,
        arrivalTime: segment.arrival.at,
        duration: itinerary.duration,
        price: price,
        currency: offer.price.currency,
        stops: itinerary.segments.length - 1,
        bookingClass: offer.travelerPricings[0].fareDetailsBySegment[0].cabin,
        source: 'amadeus'
      }
    })
  }

  // Formatar resposta Skyscanner
  formatSkyscannerResponse(data) {
    if (!data.Quotes || !Array.isArray(data.Quotes)) {
      return []
    }

    return data.Quotes.map((quote, index) => {
      const outbound = quote.OutboundLeg
      const carrier = data.Carriers.find(c => c.CarrierId === outbound.CarrierIds[0])
      const originPlace = data.Places.find(p => p.PlaceId === outbound.OriginId)
      const destPlace = data.Places.find(p => p.PlaceId === outbound.DestinationId)

      return {
        id: `sky_${index}`,
        airline: carrier ? carrier.Code : 'XX',
        flightNumber: `${carrier ? carrier.Code : 'XX'}${Math.floor(Math.random() * 9999)}`,
        origin: originPlace ? originPlace.IataCode : 'XXX',
        destination: destPlace ? destPlace.IataCode : 'XXX',
        departureTime: outbound.DepartureDate,
        arrivalTime: outbound.DepartureDate, // Skyscanner não fornece horário de chegada na API de quotes
        duration: 'PT2H30M', // Duração estimada
        price: quote.MinPrice,
        currency: 'BRL',
        stops: 0, // Assumindo voo direto
        bookingClass: 'Economy',
        source: 'skyscanner'
      }
    })
  }

  // Dados mock para fallback
  getMockFlights(searchParams) {
    const { origin, destination, departureDate } = searchParams
    const basePrice = Math.floor(Math.random() * 800) + 200
    
    const airlines = [
      { code: 'G3', name: 'GOL' },
      { code: 'JJ', name: 'LATAM' },
      { code: 'AD', name: 'Azul' },
      { code: 'TP', name: 'TAP' },
      { code: 'AF', name: 'Air France' }
    ]

    return airlines.map((airline, index) => {
      const priceVariation = (Math.random() - 0.5) * 400
      const price = Math.max(150, basePrice + priceVariation)
      const departureHour = 6 + (index * 3)
      const duration = Math.floor(Math.random() * 4) + 1
      
      return {
        id: `mock_${index}`,
        airline: airline.code,
        airlineName: airline.name,
        flightNumber: `${airline.code}${Math.floor(Math.random() * 9999)}`,
        origin,
        destination,
        departureTime: `${departureDate}T${departureHour.toString().padStart(2, '0')}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}:00`,
        arrivalTime: `${departureDate}T${(departureHour + duration).toString().padStart(2, '0')}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}:00`,
        duration: `PT${duration}H${Math.floor(Math.random() * 60)}M`,
        price: Math.round(price),
        currency: 'BRL',
        stops: Math.floor(Math.random() * 3),
        bookingClass: ['Economy', 'Premium Economy', 'Business'][Math.floor(Math.random() * 3)],
        source: 'mock'
      }
    })
  }

  // Salvar histórico de busca
  async saveSearchHistory(searchParams) {
    try {
      const database = db.getDatabase()
      const { origin, destination, departureDate, returnDate, adults, children, infants } = searchParams
      
      await database.run(`
        INSERT INTO flights (origin, destination, departure_date, return_date, passengers, search_date)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
      `, [origin, destination, departureDate, returnDate, (adults || 1) + (children || 0) + (infants || 0)])
    } catch (error) {
      console.error('Erro ao salvar histórico de busca:', error)
    }
  }

  // Salvar histórico de preços
  async savePriceHistory(flights, searchParams) {
    try {
      const database = db.getDatabase()
      const { origin, destination } = searchParams
      
      for (const flight of flights.slice(0, 5)) { // Salvar apenas os 5 melhores preços
        await database.run(`
          INSERT INTO price_history (origin, destination, price, airline, search_date)
          VALUES (?, ?, ?, ?, datetime('now'))
        `, [origin, destination, flight.price, flight.airline])
      }
    } catch (error) {
      console.error('Erro ao salvar histórico de preços:', error)
    }
  }

  // Obter histórico de preços
  async getPriceHistory(origin = null, destination = null, limit = 50) {
    try {
      const database = db.getDatabase()
      let query = 'SELECT * FROM price_history'
      const params = []
      
      if (origin && destination) {
        query += ' WHERE origin = ? AND destination = ?'
        params.push(origin, destination)
      } else if (origin) {
        query += ' WHERE origin = ?'
        params.push(origin)
      } else if (destination) {
        query += ' WHERE destination = ?'
        params.push(destination)
      }
      
      query += ' ORDER BY search_date DESC LIMIT ?'
      params.push(limit)
      
      return new Promise((resolve, reject) => {
        database.all(query, params, (err, rows) => {
          if (err) {
            reject(err)
          } else {
            resolve(rows)
          }
        })
      })
    } catch (error) {
      console.error('Erro ao obter histórico de preços:', error)
      return []
    }
  }

  // Obter rotas populares
  async getPopularRoutes(limit = 10) {
    try {
      const database = db.getDatabase()
      
      return new Promise((resolve, reject) => {
        database.all(`
          SELECT origin, destination, COUNT(*) as search_count,
                 AVG(price) as avg_price, MIN(price) as min_price
          FROM price_history 
          GROUP BY origin, destination 
          ORDER BY search_count DESC 
          LIMIT ?
        `, [limit], (err, rows) => {
          if (err) {
            reject(err)
          } else {
            resolve(rows)
          }
        })
      })
    } catch (error) {
      console.error('Erro ao obter rotas populares:', error)
      return []
    }
  }

  // Verificar preços para monitoramento
  async checkPricesForMonitoring(monitoringList) {
    const alerts = []
    
    for (const monitoring of monitoringList) {
      try {
        const searchParams = {
          origin: monitoring.origin,
          destination: monitoring.destination,
          departureDate: monitoring.departure_date,
          returnDate: monitoring.return_date,
          adults: 1
        }
        
        const flights = await this.searchFlights(searchParams)
        const cheapestFlight = flights[0]
        
        if (cheapestFlight && cheapestFlight.price <= monitoring.max_price) {
          alerts.push({
            monitoring_id: monitoring.id,
            origin: monitoring.origin,
            destination: monitoring.destination,
            current_price: cheapestFlight.price,
            max_price: monitoring.max_price,
            savings: monitoring.max_price - cheapestFlight.price,
            flight_details: JSON.stringify(cheapestFlight),
            email: monitoring.email,
            message: `Preço encontrado: R$ ${cheapestFlight.price} (economia de R$ ${monitoring.max_price - cheapestFlight.price})`
          })
        }
      } catch (error) {
        console.error(`Erro ao verificar preços para monitoramento ${monitoring.id}:`, error)
      }
    }
    
    return alerts
  }
}

module.exports = new FlightService()