import React from 'react'
import {
  Box,
  Container,
  Typography,
  Link,
  Grid,
  IconButton,
  Divider
} from '@mui/material'
import {
  GitHub,
  LinkedIn,
  Twitter,
  Email
} from '@mui/icons-material'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: 'primary.main',
        color: 'white',
        py: 4,
        mt: 'auto'
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
              ✈️ Trae Passagens
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, opacity: 0.9 }}>
              Monitore os preços de passagens aéreas e receba alertas quando encontrarmos as melhores ofertas para você.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <IconButton 
                color="inherit" 
                size="small"
                sx={{ 
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <GitHub fontSize="small" />
              </IconButton>
              <IconButton 
                color="inherit" 
                size="small"
                sx={{ 
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <LinkedIn fontSize="small" />
              </IconButton>
              <IconButton 
                color="inherit" 
                size="small"
                sx={{ 
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <Twitter fontSize="small" />
              </IconButton>
              <IconButton 
                color="inherit" 
                size="small"
                sx={{ 
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                }}
              >
                <Email fontSize="small" />
              </IconButton>
            </Box>
          </Grid>
          
          <Grid item xs={12} md={2}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Navegação
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link href="/" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Início
              </Link>
              <Link href="/search" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Buscar Voos
              </Link>
              <Link href="/monitoring" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Monitoramento
              </Link>
              <Link href="/dashboard" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Dashboard
              </Link>
            </Box>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Recursos
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Como Funciona
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Alertas de Preço
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Histórico de Preços
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                API Documentation
              </Link>
            </Box>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Suporte
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Central de Ajuda
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Contato
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Política de Privacidade
              </Link>
              <Link href="#" color="inherit" underline="hover" sx={{ opacity: 0.9 }}>
                Termos de Uso
              </Link>
            </Box>
          </Grid>
        </Grid>
        
        <Divider sx={{ my: 3, backgroundColor: 'rgba(255,255,255,0.2)' }} />
        
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2
          }}
        >
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            © {currentYear} Trae Passagens. Todos os direitos reservados.
          </Typography>
          
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            Desenvolvido com ❤️ por Trae AI
          </Typography>
        </Box>
      </Container>
    </Box>
  )
}

export default Footer