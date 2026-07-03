import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useWorkouts } from '../context/WorkoutContext';
import { useRouter } from 'expo-router';

export default function AddWorkoutScreen() {
    const { addWorkout } = useWorkouts();
    const router = useRouter();

    const [title, setTitle] = useState('');
    const [type, setType] = useState<'run' | 'bike' | 'swim' | 'volleyball'>('run');
    const [distance, setDistance] = useState('');
    const [duration, setDuration] = useState('');

    const handleSave = async () => {
        if (!title || !distance || !duration) {
            Alert.alert('Fehler', 'Bitte fülle alle Felder aus.');
            return;
        }
        await addWorkout({
            title,
            type,
            distance: parseFloat(distance),
            duration: parseInt(duration, 10)
        });
        router.back();
    };

    return (
        // Modifiziere das innerhalb der Sportart-Auswahlschleife in app/add-workout.tsx:
        <View style={styles.typeContainer}>
            {(['run', 'bike', 'swim', 'volleyball'] as const).map((t) => (
                <TouchableOpacity
                    key={t}
                    style={[styles.typeButton, type === t && styles.typeButtonActive]}
                    onPress={() => setType(t)}
                >
                    <Text style={styles.typeButtonText}>
                        {t === 'run' ? '🏃' : t === 'bike' ? '🚴' : t === 'swim' ? '🏊' : 'Volley 🏐'}
                    </Text>
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', padding: 20 },
    label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 6, marginTop: 14 },
    input: { backgroundColor: '#f0f0f4', padding: 12, borderRadius: 8, fontSize: 16, color: '#333' },
    typeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
    typeButton: { flex: 1, padding: 12, backgroundColor: '#f0f0f4', borderRadius: 8, alignItems: 'center', marginHorizontal: 4 },
    typeButtonActive: { backgroundColor: '#fc5200' },
    typeButtonText: { fontSize: 14, fontWeight: '500', color: '#555' },
    typeTextActive: { color: '#fff' },
    saveButton: { backgroundColor: '#fc5200', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 30 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});