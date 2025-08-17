import React, { useState, useRef, useEffect } from 'react'
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Divider,
  useTheme,
  useMediaQuery
} from '@mui/material'
import {
  Menu as MenuIcon,
  Flight,
  Search,
  Computer,
  Notifications,
  BarChart,
  Person,
  Login,
  Logout,
  Security
} from '@mui/icons-material'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [anchorEl, setAnchorEl] = useState(null)
  
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  const menuItems = [
    { text: 'Início', path: '/', icon: Flight },
    { text: 'Buscar Voos', path: '/search', icon: Search },
    { text: 'Monitoramento', path: '/monitoring', icon: Computer },
    { text: 'Alertas', path: '/alerts', icon: Notifications },
    { text: 'Dashboard', path: '/dashboard', icon: BarChart }
  ]

  const handleNavigation = (path) => {
    navigate(path)
    setMobileOpen(false)
  }

  const handleUserMenuOpen = (event) => {
    setAnchorEl(event.currentTarget)
  }

  const handleUserMenuClose = () => {
    setAnchorEl(null)
  }

  const handleLogout = async () => {
    await logout()
    handleUserMenuClose()
  }

  const openProfile = () => {
    navigate('/perfil')
    handleUserMenuClose()
  }

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen)
  }

  return (
    <>
      <AppBar position="sticky" sx={{ bgcolor: 'white', color: 'text.primary' }}>
        <Toolbar>
          {/* Mobile menu button */}
          {isMobile && (
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}

          {/* Logo */}
          <Typography
            variant="h6"
            component="div"
            sx={{ 
              flexGrow: 1, 
              cursor: 'pointer',
              color: 'primary.main',
              fontWeight: 'bold'
            }}
            onClick={() => navigate('/')}
          >
            ✈️ Trae Passagens
          </Typography>

          {/* Desktop Navigation */}
          {!isMobile && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path
                return (
                  <Button
                    key={item.text}
                    onClick={() => handleNavigation(item.path)}
                     startIcon={<Icon />}
                     variant={isActive ? 'contained' : 'text'}
                     color={isActive ? 'primary' : 'inherit'}
                     sx={{
                       textTransform: 'none',
                       fontWeight: 500,
                       color: isActive ? 'white' : 'text.primary'
                     }}
                   >
                     {item.text}
                   </Button>
                 )
               })}
             </Box>
           )}

          {/* Auth Section */}
          {user ? (
            <>
              <IconButton
                onClick={handleUserMenuOpen}
                sx={{ p: 0 }}
              >
                <Avatar
                  src={user.avatar}
                  sx={{ bgcolor: 'primary.main' }}
                >
                  {user.name?.charAt(0)?.toUpperCase()}
                </Avatar>
              </IconButton>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleUserMenuClose}
                onClick={handleUserMenuClose}
                PaperProps={{
                  elevation: 0,
                  sx: {
                    overflow: 'visible',
                    filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                    mt: 1.5,
                    '& .MuiAvatar-root': {
                      width: 32,
                      height: 32,
                      ml: -0.5,
                      mr: 1,
                    },
                  },
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              >
                <MenuItem onClick={openProfile}>
                  <ListItemIcon>
                    <Person fontSize="small" />
                  </ListItemIcon>
                  Meu Perfil
                </MenuItem>
                <MenuItem onClick={() => {
                  handleNavigation('/monitoring')
                  handleUserMenuClose()
                }}>
                  <ListItemIcon>
                    <Computer fontSize="small" />
                  </ListItemIcon>
                  Meus Monitoramentos
                </MenuItem>
                {user?.role === 'admin' && (
                  <MenuItem onClick={() => {
                    navigate('/admin')
                    handleUserMenuClose()
                  }}>
                    <ListItemIcon>
                      <Security fontSize="small" />
                    </ListItemIcon>
                    Painel Admin
                  </MenuItem>
                )}
                <Divider />
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon>
                    <Logout fontSize="small" />
                  </ListItemIcon>
                  Sair
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Button
              onClick={() => navigate('/login')}
              variant="outlined"
              startIcon={<Login />}
              sx={{ textTransform: 'none' }}
            >
              Entrar
            </Button>
          )}
        </Toolbar>
      </AppBar>

      
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true, // Better open performance on mobile.
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: 240 },
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography
            variant="h6"
            sx={{ 
              color: 'primary.main',
              fontWeight: 'bold',
              mb: 3
            }}
          >
            ✈️ Trae Passagens
          </Typography>
          <List>
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              return (
                <ListItem key={item.text} disablePadding>
                  <ListItemButton
                    onClick={() => handleNavigation(item.path)}
                    selected={isActive}
                    sx={{
                      borderRadius: 1,
                      mb: 0.5,
                      '&.Mui-selected': {
                        bgcolor: 'primary.main',
                        color: 'white',
                        '&:hover': {
                          bgcolor: 'primary.dark',
                        },
                        '& .MuiListItemIcon-root': {
                          color: 'white',
                        },
                      },
                    }}
                  >
                    <ListItemIcon>
                      <Icon />
                    </ListItemIcon>
                    <ListItemText primary={item.text} />
                  </ListItemButton>
                </ListItem>
              )
            })}
          </List>
        </Box>
      </Drawer>


    </>
  )
}

export default Navbar