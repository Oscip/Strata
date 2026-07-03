import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { fetchWinterthurWeather, WeeklyWeatherForecast } from '../../utils/weatherApi';
import { generateSmartCalendarPlan, DayAvailability, DayPlan, SportType } from '../../utils/biometricEngine';

const INITIAL_AVAILABILITY: DayAvailability[] = [
    { dayName: 'Montag', morningBlocked: false, afternoonBlocked: true, eveningBlocked: false },
    { dayName: 'Dienstag', morningBlocked: false, afternoonBlocked: true, eveningBlocked: false },
    { dayName: 'Mittwoch', morningBlocked: false, afternoonBlocked: false, eveningBlocked: false },
    { dayName: 'Donnerstag', morningBlocked: true, afternoonBlocked: true, eveningBlocked: false },
    { dayName: 'Freitag', morningBlocked: false, afternoonBlocked: true, eveningBlocked: true },
    { dayName: 'Samstag', morningBlocked: false, afternoonBlocked: false, eveningBlocked: false },
    { dayName: 'Sonntag', morningBlocked: false, afternoonBlocked: false, eveningBlocked: false },
];

const ALL_SPORTS: { id: SportType; label: string }[] = [
    { id: 'run', label: '🏃 Run' },
    { id: 'bike', label: '🚴 Cycle' },
    { id: 'swim', label: '🏊 Swim' },
    { id: 'volleyball', label: '🏐 Volleyball' },
    { id: 'gym_upper', label: '💪 Gym: Upper' },
    { id: 'gym_lower', label: '🏋️ Gym: Lower' },
];

export default function CalendarDashboard() {
    const [availability, setAvailability] = useState<DayAvailability[]>(INITIAL_AVAILABILITY);
    const [selectedSports, setSelectedSports] = useState<SportType[]>(['run', 'bike', 'gym_upper', 'gym_lower']);
    const [computedPlan, setComputedPlan] = useState<DayPlan[]>([]);
    const [weather, setWeather] = useState<WeeklyWeatherForecast | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        async function loadData() {
            const forecast = await fetchWinterthurWeather();
            setWeather(forecast);
            const plan = generateSmartCalendarPlan(availability, selectedSports, forecast);
            setComputedPlan(plan);
            setLoading(false);
        }
        loadData();
    }, []);

    const triggerReplan = (currentAvail: DayAvailability[], currentSports: SportType[]) => {
        if (weather) {
            const plan = generateSmartCalendarPlan(currentAvail, currentSports, weather);
            setComputedPlan(plan);
        }
    };

    const toggleSlot = (dayIdx: number, slotKey: 'morningBlocked' | 'afternoonBlocked' | 'eveningBlocked') => {
        const updated = [...availability];
        updated[dayIdx][slotKey] = !updated[dayIdx][slotKey];
        setAvailability(updated);
        triggerReplan(updated, selectedSports);
    };

    const toggleSportSelection = (sportId: SportType) => {
        let updatedSports: SportType[] = [];
        if (selectedSports.includes(sportId)) {
            updatedSports = selectedSports.filter(id => id !== sportId);
        } else {
            updatedSports = [...selectedSports, sportId];
        }
        setSelectedSports(updatedSports);
        triggerReplan(availability, updatedSports);
    };

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#fc5200" />
                <Text style={styles.loaderText}>Abgleich mit Wetterstation Winterthur...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>

                <View style={styles.header}>
                    <Text style={styles.title}>Strata Weekly Planner</Text>
                    <Text style={styles.subtitle}>Blockierte Zeiten antippen (Rot = Keine Zeit)</Text>
                </View>

                {/* Sektion 1: Sportarten-Filter */}
                <Text style={styles.sectionTitle}>1. Sportarten für diese Woche wählen</Text>
                <View style={styles.sportsRow}>
                    {ALL_SPORTS.map((sport) => {
                        const isSelected = selectedSports.includes(sport.id);
                        return (
                            <TouchableOpacity
                                key={sport.id}
                                onPress={() => toggleSportSelection(sport.id)}
                                style={[styles.sportChip, isSelected ? styles.sportChipActive : styles.sportChipInactive]}
                            >
                                <Text style={[styles.sportChipText, isSelected && styles.sportChipTextActive]}>{sport.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Sektion 2: Der interaktive Wochenkalender */}
                <Text style={styles.sectionTitle}>2. Dein Wochenkalender (Zeitverfügbarkeit)</Text>
                <View style={styles.calendarCard}>
                    {availability.map((day, dIdx) => (
                        <View key={day.dayName} style={styles.calendarRow}>
                            <Text style={styles.dayColumnLabel}>{day.dayName.substring(0, 3)}</Text>

                            <TouchableOpacity
                                onPress={() => toggleSlot(dIdx, 'morningBlocked')}
                                style={[styles.slotItem, day.morningBlocked ? styles.slotBlocked : styles.slotFree]}
                            >
                                <Text style={styles.slotItemText}>Morgen</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => toggleSlot(dIdx, 'afternoonBlocked')}
                                style={[styles.slotItem, day.afternoonBlocked ? styles.slotBlocked : styles.slotFree]}
                            >
                                <Text style={styles.slotItemText}>Mittag</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => toggleSlot(dIdx, 'eveningBlocked')}
                                style={[styles.slotItem, day.eveningBlocked ? styles.slotBlocked : styles.slotFree]}
                            >
                                <Text style={styles.slotItemText}>Abend</Text>
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>

                {/* Sektion 3: Der berechnete KI-Trainingsplan */}
                <Text style={styles.sectionTitle}>3. Generierter Trainings- & Erholungsplan</Text>
                {computedPlan.map((dayPlan, i) => (
                    <View key={i} style={styles.outputDayCard}>
                        <Text style={styles.outputDayName}>{dayPlan.dayName}</Text>
                        {dayPlan.activities.map((act, idx) => {
                            const isRest = act.sport === 'Rest Day';
                            return (
                                <View key={idx} style={[styles.actBox, isRest ? styles.actBoxRest : styles.actBoxSport]}>
                                    <View style={styles.actHeader}>
                                        <Text style={styles.actSportTitle}>{act.sport.replace('_', ' ').toUpperCase()}</Text>
                                        {!isRest && <Text style={styles.actBadge}>{act.timeSlot} | {act.environment}</Text>}
                                    </View>
                                    <Text style={styles.actDescription}>{act.notes}</Text>
                                </View>
                            );
                        })}
                    </View>
                ))}

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4f6f9', padding: 16 },
    loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loaderText: { marginTop: 12, color: '#444', fontWeight: '500' },
    header: { marginTop: 40, marginBottom: 16 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#fc5200' },
    subtitle: { fontSize: 13, color: '#666', marginTop: 2 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#333', textTransform: 'uppercase', marginVertical: 10, letterSpacing: 0.5 },
    sportsRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14, backgroundColor: '#fff', padding: 10, borderRadius: 12 },
    sportChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 6, marginBottom: 6, borderWidth: 1 },
    sportChipInactive: { backgroundColor: '#f0f2f5', borderColor: '#e4e7eb' },
    sportChipActive: { backgroundColor: '#fc5200', borderColor: '#fc5200' },
    sportChipText: { fontSize: 13, color: '#444', fontWeight: '500' },
    sportChipTextActive: { color: '#fff', fontWeight: 'bold' },
    calendarCard: { backgroundColor: '#fff', padding: 12, borderRadius: 14, marginBottom: 16 },
    calendarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
    dayColumnLabel: { width: 45, fontSize: 14, fontWeight: 'bold', color: '#333' },
    slotItem: { flex: 1, paddingVertical: 10, marginHorizontal: 3, borderRadius: 8, alignItems: 'center' },
    slotFree: { backgroundColor: '#e3f2fd', borderWidth: 1, borderColor: '#bbdefb' },
    slotBlocked: { backgroundColor: '#ffebee', borderWidth: 1, borderColor: '#ffcdd2' },
    slotItemText: { fontSize: 12, fontWeight: '600', color: '#333' },
    outputDayCard: { backgroundColor: '#fff', padding: 14, borderRadius: 14, marginBottom: 10, borderLeftWidth: 4, borderLeftColor: '#fc5200' },
    outputDayName: { fontSize: 15, fontWeight: '700', color: '#222' },
    actBox: { padding: 10, borderRadius: 8, marginTop: 8 },
    actBoxSport: { backgroundColor: '#f7f9fc', borderLeftWidth: 3, borderLeftColor: '#007aff' },
    actBoxRest: { backgroundColor: '#f0f1f3', borderLeftWidth: 3, borderLeftColor: '#8e8e93' },
    actHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    actSportTitle: { fontSize: 14, fontWeight: '700', color: '#333' },
    actBadge: { fontSize: 11, fontWeight: '700', color: '#007aff' },
    actDescription: { fontSize: 12, color: '#666', marginTop: 4, lineHeight: 16 }
});