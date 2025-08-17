// src/pages/MedicalShopDashboard.js

import { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import {
    Container, Typography, Box, Paper, List, ListItemButton, ListItemText, Grid,
    TextField, Button, Divider, FormGroup, FormControlLabel, Checkbox, Alert
} from '@mui/material';
import { format } from 'date-fns';

const MedicalShopDashboard = () => {
    const [prescriptions, setPrescriptions] = useState([]);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [dispensedMedicines, setDispensedMedicines] = useState([]);
    const [amount, setAmount] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchPrescriptions = async () => {
        try {
            const response = await api.get('/medical-shop/prescriptions');
            setPrescriptions(response.data);
        } catch (err) {
            setError('Failed to fetch prescriptions.');
            console.error(err);
        }
    };

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const handleSelectPrescription = (prescription) => {
        setSelectedPrescription(prescription);
        // Initialize the checkbox state based on the prescription data
        const initialDispensed = prescription.latest_consultation.prescription.map(med => ({
            ...med,
            dispensed: true // Default to all being dispensed
        }));
        setDispensedMedicines(initialDispensed);
        setAmount('');
        setError('');
        setSuccess('');
    };

    const handleCheckboxChange = (index) => {
        const updatedMedicines = [...dispensedMedicines];
        updatedMedicines[index].dispensed = !updatedMedicines[index].dispensed;
        setDispensedMedicines(updatedMedicines);
    };

    const handleDispense = async () => {
        if (!selectedPrescription || !amount) {
            setError('Please enter the final amount.');
            return;
        }

        const payload = {
            patient_id: selectedPrescription._id,
            consultation_id: selectedPrescription.latest_consultation.consultation_id,
            prescription: dispensedMedicines,
            amount: parseFloat(amount)
        };

        try {
            const response = await api.put('/medical-shop/dispense', payload);
            setSuccess(response.data.msg);
            setSelectedPrescription(null); // Clear selection
            fetchPrescriptions(); // Refresh the list
        } catch (err) {
            setError(err.response?.data?.msg || 'Failed to update prescription status.');
        }
    };

    return (
        <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
            <Typography variant="h4" gutterBottom>Medical Shop Dashboard</Typography>
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            
            <Grid container spacing={3}>
                {/* Pending Prescriptions List */}
                <Grid item xs={12} md={4}>
                    <Paper elevation={3} sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>Today's Pending Prescriptions</Typography>
                        <List component="nav">
                            {prescriptions.length > 0 ? (
                                prescriptions.map(p => (
                                    <ListItemButton
                                        key={p._id}
                                        selected={selectedPrescription?._id === p._id}
                                        onClick={() => handleSelectPrescription(p)}
                                    >
                                        <ListItemText
                                            primary={p.name}
                                            secondary={`Visited: ${format(new Date(p.latest_consultation.date), 'p')}`}
                                        />
                                    </ListItemButton>
                                ))
                            ) : (
                                <Typography sx={{ p: 2, color: 'text.secondary' }}>
                                    No pending prescriptions for today.
                                </Typography>
                            )}
                        </List>
                    </Paper>
                </Grid>

                {/* Prescription Details */}
                <Grid item xs={12} md={8}>
                    {selectedPrescription ? (
                        <Paper elevation={3} sx={{ p: 3 }}>
                            <Typography variant="h5" gutterBottom>{selectedPrescription.name}</Typography>
                            <Typography variant="body1" color="text.secondary">Phone: {selectedPrescription.phone}</Typography>
                            <Divider sx={{ my: 2 }} />
                            
                            <Typography variant="h6">Prescription Details</Typography>
                            <Typography variant="subtitle2" color="text.secondary">
                                Diagnosis: {selectedPrescription.latest_consultation.diagnosis}
                            </Typography>

                            <FormGroup sx={{ mt: 2 }}>
                                {dispensedMedicines.map((med, index) => (
                                    <FormControlLabel
                                        key={index}
                                        control={
                                            <Checkbox
                                                checked={med.dispensed}
                                                onChange={() => handleCheckboxChange(index)}
                                            />
                                        }
                                        label={`${med.medicine} - ${med.dosage}`}
                                    />
                                ))}
                            </FormGroup>

                            <TextField
                                label="Final Amount Received"
                                type="number"
                                fullWidth
                                margin="normal"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                InputProps={{ startAdornment: <Typography sx={{ mr: 1 }}>₹</Typography> }}
                            />

                            <Button
                                variant="contained"
                                color="primary"
                                sx={{ mt: 2 }}
                                onClick={handleDispense}
                                disabled={!amount}
                            >
                                Mark as Dispensed
                            </Button>
                        </Paper>
                    ) : (
                        <Paper elevation={3} sx={{ p: 3, textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Typography variant="h6" color="text.secondary">
                                Select a patient from the list to view their prescription.
                            </Typography>
                        </Paper>
                    )}
                </Grid>
            </Grid>
        </Container>
    );
};

export default MedicalShopDashboard;