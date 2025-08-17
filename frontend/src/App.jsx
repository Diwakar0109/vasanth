import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NurseDashboard from './pages/NurseDashboard.jsx';
import DoctorDashboard from './pages/DoctorDashboard.jsx';
import MedicalShopDashboard from './pages/MedicalShopDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ProtectedRoute from './components/common/ProtectedRoute.jsx';
import Navbar from './components/common/Navbar.jsx';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';

// A professional and clean theme for the clinic app
const theme = createTheme({
    palette: {
        mode: 'light',
        primary: {
            main: '#00529B', // A calming blue
        },
        secondary: {
            main: '#2E7D32', // A positive green
        },
        background: {
            default: '#f4f6f8', // A very light grey
            paper: '#ffffff',
        }
    },
    typography: {
        fontFamily: 'Roboto, sans-serif',
        h4: { fontWeight: 600 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
    },
});

function App() {
    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <AuthProvider>
                <Router>
                    <Navbar />
                    <main>
                        <Routes>
                            <Route path="/login" element={<LoginPage />} />
                            
                            {/* Protected Routes */}
                            <Route path="/nurse" element={<ProtectedRoute roles={['nurse']}><NurseDashboard /></ProtectedRoute>} />
                            <Route path="/doctor" element={<ProtectedRoute roles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
                            <Route path="/medical-shop" element={<ProtectedRoute roles={['medical_shop']}><MedicalShopDashboard /></ProtectedRoute>} />
                            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

                            {/* Default route */}
                            <Route path="/" element={<Navigate to="/login" />} />
                        </Routes>
                    </main>
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}

export default App;