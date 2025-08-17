// src/components/common/Navbar.jsx

import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx'; // Make sure the path is correct
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';

const Navbar = () => {
    const { auth, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const getDashboardPath = () => {
        if (!auth.role) return '/login'; // Default to login if no role
        const roleToPath = {
            admin: '/admin',
            doctor: '/doctor',
            nurse: '/nurse',
            medical_shop: '/medical-shop'
        };
        return roleToPath[auth.role] || '/login';
    };
    
    return (
        <AppBar position="static">
            <Toolbar>
                <LocalHospitalIcon sx={{ mr: 1 }} />
                <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
                    <Link to={getDashboardPath()} style={{ textDecoration: 'none', color: 'inherit' }}>
                        ClinicSystem
                    </Link>
                </Typography>
                
                {/* Check for auth.token AND auth.role before rendering */}
                {auth.token && auth.role && (
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Typography sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>
                           {/* THE FIX IS HERE: We check if auth.role exists before calling .replace() */}
                           Welcome, <strong>{auth.name || 'User'}</strong> ({auth.role ? auth.role.replace('_', ' ') : ''})
                        </Typography>
                        <Button color="inherit" onClick={handleLogout} variant="outlined">
                            Logout
                        </Button>
                    </Box>
                )}
            </Toolbar>
        </AppBar>
    );
};

export default Navbar;