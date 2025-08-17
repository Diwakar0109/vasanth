import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const ProtectedRoute = ({ children, roles }) => {
    const { auth } = useAuth();
    const location = useLocation();

    if (!auth.token) {
        // User not logged in, redirect to login page
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (roles && !roles.includes(auth.role)) {
        // User is logged in but does not have the required role
        // Redirect them to the login page (or an "Unauthorized" page)
        return <Navigate to="/login" replace />;
    }

    // User is authenticated and has the required role, render the component
    return children;
};

export default ProtectedRoute;