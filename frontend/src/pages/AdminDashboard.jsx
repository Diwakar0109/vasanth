// src/pages/AdminDashboard.js

import React from 'react';
import { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import {
    Container, Typography, Box, Paper, Grid, TextField, Button,
    FormControl, InputLabel, Select, MenuItem, Alert, TableContainer,
    Table, TableHead, TableRow, TableCell, TableBody
} from '@mui/material';

const AdminDashboard = () => {
    const [users, setUsers] = useState([]);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: ''
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchUsers = async () => {
        try {
            const response = await api.get('/admin/users');
            setUsers(response.data);
        } catch (err) {
            console.error('Failed to fetch users:', err);
            setError('Could not load user data.');
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleInputChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        if (!formData.name || !formData.email || !formData.password || !formData.role) {
            setError('All fields are required.');
            return;
        }

        try {
            const response = await api.post('/register', formData);
            setSuccess(response.data.msg);
            // Clear form
            setFormData({ name: '', email: '', password: '', role: '' });
            fetchUsers(); // Refresh the user list
        } catch (err) {
            setError(err.response?.data?.msg || 'Registration failed.');
        }
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" gutterBottom>Admin Dashboard</Typography>

            <Grid container spacing={4}>
                {/* Register New User Form */}
                <Grid item xs={12} md={5}>
                    <Paper elevation={3} sx={{ p: 3 }}>
                        <Typography variant="h6" gutterBottom>Register New User</Typography>
                        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                        <Box component="form" onSubmit={handleSubmit}>
                            <TextField
                                label="Full Name"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                fullWidth
                                required
                                margin="normal"
                            />
                            <TextField
                                label="Email Address"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                fullWidth
                                required
                                margin="normal"
                            />
                            <TextField
                                label="Password"
                                name="password"
                                type="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                fullWidth
                                required
                                margin="normal"
                            />
                            <FormControl fullWidth margin="normal" required>
                                <InputLabel id="role-select-label">Role</InputLabel>
                                <Select
                                    labelId="role-select-label"
                                    name="role"
                                    value={formData.role}
                                    label="Role"
                                    onChange={handleInputChange}
                                >
                                    <MenuItem value="doctor">Doctor</MenuItem>
                                    <MenuItem value="nurse">Nurse</MenuItem>
                                    <MenuItem value="medical_shop">Medical Shop</MenuItem>
                                </Select>
                            </FormControl>
                            <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }}>
                                Register User
                            </Button>
                        </Box>
                    </Paper>
                </Grid>

                {/* Users List */}
                <Grid item xs={12} md={7}>
                    <Paper elevation={3}>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Name</TableCell>
                                        <TableCell>Email</TableCell>
                                        <TableCell>Role</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {users.map((user) => (
                                        <TableRow key={user._id}>
                                            <TableCell>{user.name}</TableCell>
                                            <TableCell>{user.email}</TableCell>
                                            <TableCell sx={{ textTransform: 'capitalize' }}>
                                                {user.role.replace('_', ' ')}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>
                </Grid>
            </Grid>
        </Container>
    );
};

export default AdminDashboard;