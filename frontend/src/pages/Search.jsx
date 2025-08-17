import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Box,
  InputAdornment,
  Alert,
  CircularProgress,
  Divider
} from '@mui/material';
import {
  FlightTakeoff,
  FlightLand,
  Search as SearchIcon,
  CalendarToday,
  SwapHoriz,
  Person
} from '@mui/icons-material';
import dayjs from 'dayjs';
import api from '../services/api';
import CityAutocomplete from '../components/CityAutocomplete';

const Search = () => {
  const [searchData, setSearchData] = useState({
    origin: '',
    destination: '',
    departureDate: dayjs(),
    passengers: 1
  });
  
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (field, value) => {
    setSearchData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSwapCities = () => {
    setSearchData(prev => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin
    }));
  };

  const handleSearch = async () => {
    if (!searchData.origin || !searchData.destination) {
      setError('Por favor, preencha origem e destino');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await api.get('/flights/search', {
        params: {
          origin: searchData.origin,
          destination: searchData.destination,
          departureDate: searchData.departureDate.format('YYYY-MM-DD'),
          passengers: searchData.passengers
        }
      });
      
      setFlights(response.data);
    } catch (err) {
      setError('Erro ao buscar voos. Tente novamente.');
      console.error('Erro na busca:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper 
        elevation={3} 
        sx={{ 
          p: 4, 
          mb: 4,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          borderRadius: 3
        }}
      >
        <Typography 
          variant="h4" 
          component="h1" 
          gutterBottom 
          sx={{ 
            textAlign: 'center', 
            fontWeight: 'bold',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
          }}
        >
          Buscar Passagens Aéreas
        </Typography>
        
        <Paper 
          elevation={2} 
          sx={{ 
            p: 3, 
            mt: 3,
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 2
          }}
        >
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={4}>
              <CityAutocomplete
                label="Cidade de Origem"
                placeholder="Ex: São Paulo - SP"
                value={searchData.origin}
                onChange={(value) => handleInputChange('origin', value)}
                icon={<FlightTakeoff color="primary" />}
              />
            </Grid>
            
            <Grid item xs={12} md={1} sx={{ textAlign: 'center' }}>
              <Button
                variant="outlined"
                onClick={handleSwapCities}
                sx={{ 
                  minWidth: 'auto',
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  p: 0
                }}
              >
                <SwapHoriz />
              </Button>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <CityAutocomplete
                label="Cidade de Destino"
                placeholder="Ex: Rio de Janeiro - RJ"
                value={searchData.destination}
                onChange={(value) => handleInputChange('destination', value)}
                icon={<FlightLand color="primary" />}
              />
            </Grid>
          
            <Grid item xs={12} md={2}>
              <TextField
                fullWidth
                label="Data de Ida"
                type="date"
                value={searchData.departureDate ? searchData.departureDate.format('YYYY-MM-DD') : ''}
                onChange={(e) => handleInputChange('departureDate', dayjs(e.target.value))}
                InputLabelProps={{
                  shrink: true,
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <CalendarToday color="primary" />
                    </InputAdornment>
                  ),
                }}
                inputProps={{
                  min: dayjs().format('YYYY-MM-DD')
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={1}>
              <TextField
                fullWidth
                label="Passageiros"
                type="number"
                value={searchData.passengers}
                onChange={(e) => handleInputChange('passengers', parseInt(e.target.value))}
                inputProps={{ min: 1, max: 9 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person color="primary" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
          </Grid>
          
          <Divider sx={{ my: 3 }} />
          
          <Box sx={{ textAlign: 'center' }}>
            <Button
              variant="contained"
              size="large"
              onClick={handleSearch}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
              sx={{ 
                px: 6, 
                py: 2,
                fontSize: '1.1rem',
                fontWeight: 'bold',
                borderRadius: 3,
                background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 203, 243, .3)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #1976D2 30%, #1CB5E0 90%)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 6px 10px 4px rgba(33, 203, 243, .3)'
                },
                transition: 'all 0.3s ease'
              }}
            >
              {loading ? 'Buscando Voos...' : 'Buscar Voos'}
            </Button>
          </Box>
          
          {error && (
            <Alert 
              severity="error" 
              sx={{ 
                mt: 3,
                borderRadius: 2,
                '& .MuiAlert-message': {
                  fontWeight: 500
                }
              }}
            >
              {error}
            </Alert>
          )}
        </Paper>
      </Paper>
      
      {flights.length > 0 && (
        <Box>
          <Typography variant="h5" gutterBottom>
            Resultados da Busca ({flights.length} voos encontrados)
          </Typography>
          
          <Grid container spacing={2}>
            {flights.map((flight, index) => (
              <Grid item xs={12} key={index}>
                <Card elevation={2}>
                  <CardContent>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={12} md={3}>
                        <Typography variant="h6" color="primary">
                          {flight.airline}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Voo {flight.flightNumber}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={12} md={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6">{flight.departureTime}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {flight.origin}
                            </Typography>
                          </Box>
                          
                          <Box sx={{ flex: 1, mx: 2, textAlign: 'center' }}>
                            <Typography variant="body2" color="text.secondary">
                              {flight.duration}
                            </Typography>
                            <Box sx={{ height: 2, backgroundColor: 'primary.main', my: 1 }} />
                            <Typography variant="body2" color="text.secondary">
                              {flight.stops === 0 ? 'Direto' : `${flight.stops} parada(s)`}
                            </Typography>
                          </Box>
                          
                          <Box sx={{ textAlign: 'center' }}>
                            <Typography variant="h6">{flight.arrivalTime}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {flight.destination}
                            </Typography>
                          </Box>
                        </Box>
                      </Grid>
                      
                      <Grid item xs={12} md={3} sx={{ textAlign: 'right' }}>
                        <Typography variant="h5" color="primary" sx={{ fontWeight: 'bold' }}>
                          R$ {flight.price.toFixed(2)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          por pessoa
                        </Typography>
                        <Button 
                          variant="contained" 
                          sx={{ mt: 1 }}
                          fullWidth
                        >
                          Selecionar
                        </Button>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
};

export default Search;