import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Workout {
    id: string;
    title: string;
    type: 'run' | 'bike' | 'swim' | 'volleyball'; // Volleyball hinzugefügt
    distance?: number; // Optional, da Volleyball/Schwimmen oft in Hallen/Zeit gemessen wird
    duration: number; // Minuten
    createdAt: string;
}

interface WorkoutContextType {
    workouts: Workout[];
    addWorkout: (workout: Omit<Workout, 'id' | 'createdAt'>) => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

export const WorkoutProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [workouts, setWorkouts] = useState<Workout[]>([]);

    // Daten beim App-Start laden
    useEffect(() => {
        const loadWorkouts = async () => {
            try {
                const stored = await AsyncStorage.getItem('@strata_workouts');
                if (stored) setWorkouts(JSON.parse(stored));
            } catch (e) {
                console.error("Fehler beim Laden der Daten", e);
            }
        };
        loadWorkouts();
    }, []);

    // Neues Training hinzufügen und speichern
    const addWorkout = async (newWorkout: Omit<Workout, 'id' | 'createdAt'>) => {
        const fullWorkout: Workout = {
            ...newWorkout,
            id: Math.random().toString(36).substring(2, 9),
            createdAt: new Date().toISOString()
        };
        const updatedList = [fullWorkout, ...workouts];
        setWorkouts(updatedList);
        try {
            await AsyncStorage.setItem('@strata_workouts', JSON.stringify(updatedList));
        } catch (e) {
            console.error("Fehler beim Speichern der Daten", e);
        }
    };

    return (
        <WorkoutContext.Provider value={{ workouts, addWorkout }}>
            {children}
        </WorkoutContext.Provider>
    );
};

export const useWorkouts = () => {
    const context = useContext(WorkoutContext);
    if (!context) throw new Error('useWorkouts muss im WorkoutProvider verwendet werden');
    return context;
};