import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { Container, Typography, Box, Paper, List, ListItem, ListItemButton, ListItemText, Grid, TextField, Button, Divider, Accordion, AccordionSummary, AccordionDetails, Chip } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { format } from 'date-fns';

const DoctorDashboard = () => {
    const [queue, setQueue] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [patientHistory, setPatientHistory] = useState(null);
    
    // Form state
    const [diagnosis, setDiagnosis] = useState('');
    const [prescription, setPrescription] = useState([{ medicine: '', dosage: '' }]);
    const [followUpDate, setFollowUpDate] = useState('');
    const [currentConsultationId, setCurrentConsultationId] = useState(null);

    const fetchQueue = async () => {
        const response = await api.get('/doctor/queue');
        setQueue(response.data);
    };

    useEffect(() => {
        fetchQueue();
    }, []);

    const handleSelectPatient = async (patientInQueue) => {
        setSelectedPatient(patientInQueue);
        const response = await api.get(`/doctor/patient/${patientInQueue.patient_id}`);
        setPatientHistory(response.data);
        // Reset form for new patient
        resetForm();
    };

    const resetForm = () => {
        setDiagnosis('');
        setPrescription([{ medicine: '', dosage: '' }]);
        setFollowUpDate('');
        setCurrentConsultationId(null);
    };
    
    const handlePrescriptionChange = (index, field, value) => {
        const newPrescription = [...prescription];
        newPrescription[index][field] = value;
        setPrescription(newPrescription);
    };

    const addPrescriptionRow = () => {
        setPrescription([...prescription, { medicine: '', dosage: '' }]);
    };
    
    const handleSaveConsultation = async () => {
        const payload = {
            diagnosis,
            prescription: prescription.filter(p => p.medicine), // Filter out empty rows
            follow_up_date: followUpDate,
            consultation_id: currentConsultationId
        };

        try {
            if (currentConsultationId) { // Editing
                await api.put(`/doctor/consultation/${selectedPatient.patient_id}`, payload);
            } else { // Creating new
                await api.post(`/doctor/consultation/${selectedPatient.patient_id}`, payload);
            }
            // Refresh data
            fetchQueue();
            setSelectedPatient(null);
            setPatientHistory(null);
            resetForm();
        } catch (error) {
            console.error("Failed to save consultation", error);
        }
    };
    
    const handleEditConsultation = (consultation) => {
        // Populate the form with existing data to edit
        setDiagnosis(consultation.diagnosis);
        setPrescription(consultation.prescription.length > 0 ? consultation.prescription : [{ medicine: '', dosage: '' }]);
        setFollowUpDate(consultation.follow_up_date ? format(new Date(consultation.follow_up_date), 'yyyy-MM-dd') : '');
        setCurrentConsultationId(consultation.consultation_id);
    };

    return (
        <Container maxWidth="xl" sx={{ mt: 4 }}>
            <Typography variant="h4" gutterBottom>Doctor Dashboard</Typography>
            <Grid container spacing={3}>
                {/* Patient Queue */}
                <Grid item xs={12} md={4}>
                    <Paper elevation={3} sx={{ p: 2 }}>
                        <Typography variant="h6">Waiting Patients</Typography>
                        <List>
                            {queue.map(p => (
                                <ListItemButton key={p._id} onClick={() => handleSelectPatient(p)} selected={selectedPatient?.patient_id === p.patient_id}>
                                    <ListItemText primary={`#${p.token_number} - ${p.patient_name}`} />
                                </ListItemButton>
                            ))}
                            {queue.length === 0 && <Typography sx={{p: 2}}>No patients waiting.</Typography>}
                        </List>
                    </Paper>
                </Grid>

                {/* Patient Details & Consultation */}
                <Grid item xs={12} md={8}>
                    {selectedPatient && patientHistory ? (
                        <Paper elevation={3} sx={{ p: 3 }}>
                            <Typography variant="h5">{patientHistory.name}</Typography>
                            <Typography variant="body1">Age: {patientHistory.age}, Phone: {patientHistory.phone}</Typography>
                            <Divider sx={{ my: 2 }} />

                            {/* Previous History */}
                            <Box sx={{ mb: 4 }}>
                                <Typography variant="h6">Patient History</Typography>
                                {patientHistory.consultations.map(c => (
                                    <Accordion key={c.consultation_id}>
                                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                            <Typography sx={{ flexShrink: 0, mr: 2 }}>{format(new Date(c.date), 'dd-MMM-yyyy')}</Typography>
                                            <Typography sx={{ color: 'text.secondary' }}>{c.diagnosis}</Typography>
                                            {c.status === 'dispensed' && <Chip label="Meds Taken" color="success" size="small" sx={{ml: 'auto'}}/>}
                                        </AccordionSummary>
                                        <AccordionDetails>
                                            <Typography variant="subtitle2">Prescription:</Typography>
                                            <ul>{c.prescription.map((p, i) => <li key={i}>{p.medicine} - {p.dosage}</li>)}</ul>
                                            <Button size="small" onClick={() => handleEditConsultation(c)}>Edit this visit</Button>
                                        </AccordionDetails>
                                    </Accordion>
                                ))}
                            </Box>

                            {/* Current Consultation Form */}
                            <Box component="form" noValidate autoComplete="off">
                                <Typography variant="h6">{currentConsultationId ? 'Editing Visit' : 'Current Visit'}</Typography>
                                <TextField label="Diagnosis" fullWidth multiline rows={3} margin="normal" value={diagnosis} onChange={e => setDiagnosis(e.target.value)} />
                                <Typography variant="subtitle1" sx={{mt: 2}}>Prescription</Typography>
                                {prescription.map((p, index) => (
                                    <Grid container spacing={2} key={index}>
                                        <Grid item xs={6}><TextField label="Medicine" fullWidth margin="dense" value={p.medicine} onChange={e => handlePrescriptionChange(index, 'medicine', e.target.value)} /></Grid>
                                        <Grid item xs={6}><TextField label="Dosage" fullWidth margin="dense" value={p.dosage} onChange={e => handlePrescriptionChange(index, 'dosage', e.target.value)} /></Grid>
                                    </Grid>
                                ))}
                                <Button onClick={addPrescriptionRow} sx={{mt: 1}}>Add Medicine</Button>
                                <TextField label="Follow-up Date" type="date" fullWidth margin="normal" InputLabelProps={{ shrink: true }} value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} />
                                <Button variant="contained" color="primary" sx={{ mt: 2 }} onClick={handleSaveConsultation}>
                                    {currentConsultationId ? 'Update & Complete' : 'Mark as Complete'}
                                </Button>
                            </Box>
                        </Paper>
                    ) : (
                        <Paper elevation={3} sx={{ p: 3, textAlign: 'center' }}>
                            <Typography variant="h6">Select a patient from the queue to begin.</Typography>
                        </Paper>
                    )}
                </Grid>
            </Grid>
        </Container>
    );
};

export default DoctorDashboard;