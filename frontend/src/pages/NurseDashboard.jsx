import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { Container, Typography, Box, TextField, Button, Paper, List, ListItem, ListItemText, Divider, Alert } from '@mui/material';

const NurseDashboard = () => {
    const [patientName, setPatientName] = useState('');
    const [patientPhone, setPatientPhone] = useState('');
    const [patientAge, setPatientAge] = useState('');
    const [queue, setQueue] = useState([]);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchQueue = async () => {
        try {
            const response = await api.get('/nurse/queue');
            setQueue(response.data);
        } catch (error) {
            console.error("Error fetching queue:", error);
            setError('Failed to fetch patient queue.');
        }
    };

    useEffect(() => {
        fetchQueue();
    }, []);

    const handleAddToken = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        try {
            const response = await api.post('/nurse/add-token', {
                name: patientName,
                phone: patientPhone,
                age: patientAge
            });
            setMessage(response.data.msg);
            setPatientName('');
            setPatientPhone('');
            setPatientAge('');
            fetchQueue(); // Refresh queue after adding
        } catch (err) {
            setError(err.response?.data?.msg || 'An error occurred.');
        }
    };

    return (
        <Container maxWidth="lg" sx={{ mt: 4 }}>
            <Typography variant="h4" gutterBottom>Nurse Dashboard</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { md: '1fr 2fr' }, gap: 3 }}>
                {/* Add Token Form */}
                <Paper elevation={3} sx={{ p: 3 }}>
                    <Typography variant="h6" gutterBottom>Add Patient to Queue</Typography>
                    <Box component="form" onSubmit={handleAddToken}>
                        {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                        <TextField label="Patient Name" fullWidth required margin="normal" value={patientName} onChange={e => setPatientName(e.target.value)} />
                        <TextField label="Phone Number" fullWidth required margin="normal" value={patientPhone} onChange={e => setPatientPhone(e.target.value)} />
                        <TextField label="Age" type="number" fullWidth margin="normal" value={patientAge} onChange={e => setPatientAge(e.target.value)} />
                        <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }}>Create Token</Button>
                    </Box>
                </Paper>

                {/* Today's Queue */}
                <Paper elevation={3} sx={{ p: 3 }}>
                    <Typography variant="h6" gutterBottom>Today's Patient Queue</Typography>
                    <List>
                        {queue.map((p, index) => (
                            <React.Fragment key={p._id}>
                                <ListItem>
                                    <ListItemText
                                        primary={`#${p.token_number} - ${p.patient_name}`}
                                        secondary={`Status: ${p.status.charAt(0).toUpperCase() + p.status.slice(1)}`}
                                    />
                                </ListItem>
                                {index < queue.length - 1 && <Divider />}
                            </React.Fragment>
                        ))}
                        {queue.length === 0 && <Typography>No patients in the queue yet.</Typography>}
                    </List>
                </Paper>
            </Box>
        </Container>
    );
};

export default NurseDashboard;