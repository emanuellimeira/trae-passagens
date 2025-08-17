import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Paper,
  Avatar
} from '@mui/material';
import {
  TrendingDown,
  Notifications,
  BarChart,
  FlashOn,
  Security,
  Flight
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { styled } from '@mui/material/styles';

const HeroSection = styled(Box)(({ theme }) => ({
  background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
  color: 'white',
  padding: theme.spacing(8, 0),
  marginBottom: theme.spacing(6),
  borderRadius: theme.spacing(2),
  position: 'relative',
  overflow: 'hidden'
}));

const StatsCard = styled(Card)(({ theme }) => ({
  textAlign: 'center',
  transition: 'transform 0.3s ease-in-out',
  '&:hover': {
    transform: 'translateY(-8px)'
  }
}));

const FeatureCard = styled(Card)(({ theme }) => ({
  textAlign: 'center',
  height: '100%',
  transition: 'all 0.3s ease-in-out',
  '&:hover': {
    transform: 'translateY(-8px)',
    boxShadow: theme.shadows[8]
  }
}));

const CTASection = styled(Paper)(({ theme }) => ({
  backgroundColor: theme.palette.grey[50],
  padding: theme.spacing(8),
  textAlign: 'center',
  borderRadius: theme.spacing(3)
}));

const Home = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: TrendingDown,
      title: 'Monitoramento de Preços',
      description: 'Acompanhe a variação de preços das suas rotas favoritas em tempo real'
    },
    {
      icon: Notifications,
      title: 'Alertas Inteligentes',
      description: 'Receba notificações quando os preços caírem abaixo do valor desejado'
    },
    {
      icon: BarChart,
      title: 'Análise de Tendências',
      description: 'Visualize gráficos e estatísticas para tomar melhores decisões'
    },
    {
      icon: FlashOn,
      title: 'Busca Rápida',
      description: 'Compare preços de múltiplas companhias aéreas instantaneamente'
    },
    {
      icon: Security,
      title: 'Dados Seguros',
      description: 'Seus dados pessoais e preferências são protegidos com segurança'
    },
    {
      icon: Flight,
      title: 'Múltiplas Rotas',
      description: 'Monitore quantas rotas quiser simultaneamente'
    }
  ];

  const stats = [
    { number: '10K+', label: 'Usuários Ativos' },
    { number: '50K+', label: 'Voos Monitorados' },
    { number: '30%', label: 'Economia Média' },
    { number: '24/7', label: 'Monitoramento' }
  ];

  return (
    <Container maxWidth="lg">
      {/* Hero Section */}
      <HeroSection>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography variant="h2" component="h1" sx={{ fontWeight: 'bold', mb: 3 }}>
                Encontre as{' '}
                <Typography component="span" variant="h2" sx={{ color: '#ffeb3b', fontWeight: 'bold' }}>
                  Melhores Ofertas
                </Typography>
                {' '}de Passagens
              </Typography>
              
              <Typography variant="h5" sx={{ mb: 4, opacity: 0.9, fontWeight: 300 }}>
                Monitore preços automaticamente e receba alertas quando encontrarmos os melhores preços para suas viagens.
              </Typography>
              
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={() => navigate('/search')}
                  sx={{
                    bgcolor: 'white',
                    color: 'primary.main',
                    fontWeight: 'bold',
                    px: 4,
                    py: 1.5,
                    '&:hover': {
                      bgcolor: 'grey.50',
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  Buscar Voos
                </Button>
                
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => navigate('/monitoring')}
                  sx={{
                    borderColor: 'white',
                    color: 'white',
                    fontWeight: 'bold',
                    px: 4,
                    py: 1.5,
                    '&:hover': {
                      borderColor: 'white',
                      bgcolor: 'rgba(255, 255, 255, 0.1)',
                      transform: 'translateY(-2px)'
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  Criar Alerta
                </Button>
              </Box>
            </Grid>
            
            <Grid item xs={12} md={6} sx={{ display: 'flex', justifyContent: 'center' }}>
              <Paper
                elevation={8}
                sx={{
                  p: 3,
                  borderRadius: 3,
                  bgcolor: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  maxWidth: 300,
                  width: '100%'
                }}
              >
                <Box sx={{ textAlign: 'center', color: 'text.primary' }}>
                  <Avatar
                    sx={{
                      width: 80,
                      height: 80,
                      bgcolor: 'primary.main',
                      fontSize: '2rem',
                      mx: 'auto',
                      mb: 2
                    }}
                  >
                    ✈️
                  </Avatar>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                    Exemplo de Alerta
                  </Typography>
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    São Paulo → Rio de Janeiro
                  </Typography>
                  <Box
                    sx={{
                      bgcolor: 'success.light',
                      color: 'success.dark',
                      px: 2,
                      py: 0.5,
                      borderRadius: 2,
                      fontSize: '0.875rem',
                      fontWeight: 'bold',
                      mb: 2,
                      display: 'inline-block'
                    }}
                  >
                    Preço caiu 25%!
                  </Box>
                  <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'success.main', mb: 0.5 }}>
                    R$ 299
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Era R$ 399
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </HeroSection>

      {/* Stats Section */}
      <Box sx={{ mb: 8 }}>
        <Grid container spacing={3}>
          {stats.map((stat, index) => (
            <Grid item xs={6} md={3} key={index}>
              <StatsCard elevation={2}>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant="h3" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
                    {stat.number}
                  </Typography>
                  <Typography color="text.secondary">
                    {stat.label}
                  </Typography>
                </CardContent>
              </StatsCard>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Features Section */}
      <Box sx={{ mb: 8 }}>
        <Typography variant="h3" component="h2" sx={{ textAlign: 'center', fontWeight: 'bold', mb: 6 }}>
          Por que escolher o Trae Passagens?
        </Typography>
        
        <Grid container spacing={4}>
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Grid item xs={12} md={6} lg={4} key={index}>
                <FeatureCard elevation={2}>
                  <CardContent sx={{ p: 3 }}>
                    <Avatar
                      sx={{
                        width: 64,
                        height: 64,
                        bgcolor: 'primary.main',
                        mx: 'auto',
                        mb: 2
                      }}
                    >
                      <IconComponent sx={{ fontSize: 32, color: 'white' }} />
                    </Avatar>
                    
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                      {feature.title}
                    </Typography>
                    
                    <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
                      {feature.description}
                    </Typography>
                  </CardContent>
                </FeatureCard>
              </Grid>
            );
          })}
        </Grid>
      </Box>

      {/* CTA Section */}
      <CTASection elevation={0}>
        <Typography variant="h3" component="h2" sx={{ fontWeight: 'bold', mb: 2 }}>
          Pronto para economizar nas suas viagens?
        </Typography>
        
        <Typography variant="h5" color="text.secondary" sx={{ mb: 4, fontWeight: 300 }}>
          Comece agora mesmo a monitorar os preços das suas rotas favoritas
        </Typography>
        
        <Button
          variant="contained"
          size="large"
          onClick={() => navigate('/search')}
          sx={{
            px: 6,
            py: 2,
            fontSize: '1.125rem',
            fontWeight: 'bold',
            borderRadius: 3,
            '&:hover': {
              transform: 'translateY(-2px)'
            },
            transition: 'all 0.3s ease'
          }}
        >
          Começar Agora
        </Button>
      </CTASection>
    </Container>
  );
};

export default Home;