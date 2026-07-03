// utils/biometricEngine.ts
import { WeeklyWeatherForecast } from './weatherApi';

export type SportType = 'run' | 'bike' | 'swim' | 'volleyball' | 'gym_upper' | 'gym_lower';

export interface DayAvailability {
    dayName: string;
    morningBlocked: boolean;
    afternoonBlocked: boolean;
    eveningBlocked: boolean;
}

export interface PlannedActivity {
    sport: SportType | 'Rest Day';
    timeSlot: 'Morgen' | 'Nachmittag' | 'Abend' | '-';
    environment: 'Indoor' | 'Outdoor' | '-';
    notes: string;
}

export interface DayPlan {
    dayName: string;
    activities: PlannedActivity[];
}

// Ordnet Sportarten ihren Muskelgruppen zu
const getMuscleGroup = (sport: string): string => {
    if (sport === 'run' || sport === 'gym_lower') return 'lower_heavy';
    if (sport === 'bike') return 'lower_linear';
    if (sport === 'gym_upper' || sport === 'swim') return 'upper';
    if (sport === 'volleyball') return 'full';
    return 'none';
};

export const generateSmartCalendarPlan = (
    availability: DayAvailability[],
    selectedSports: SportType[],
    weather: WeeklyWeatherForecast
): DayPlan[] => {

    if (selectedSports.length === 0) {
        return availability.map(d => ({
            dayName: d.dayName,
            activities: [{ sport: 'Rest Day', timeSlot: '-', environment: '-', notes: 'Keine Sportarten ausgewählt.' }]
        }));
    }

    // Wir versuchen, alle ausgewählten Sportarten in der Woche unterzubringen
    let sportsToSchedule = [...selectedSports];
    const finalPlan: DayPlan[] = availability.map(d => ({ dayName: d.dayName, activities: [] }));

    // Tracker für die Muskelhistorie über die Woche hinweg
    let recentMuscles: string[] = [];

    // Hilfsfunktion: Prüft, ob eine Sportart anatomisch an diesem Tag erlaubt ist
    const isMuscleSafe = (sport: SportType): boolean => {
        const currentMuscle = getMuscleGroup(sport);
        if (currentMuscle === 'none') return true;

        // Holt die letzten zwei beanspruchten Muskelgruppen aus der Historie
        const lastTwo = recentMuscles.slice(-2);
        return !lastTwo.includes(currentMuscle);
    };

    // Hilfsfunktion: Ermittelt das Wetter für eine bestimmte Stunde an einem bestimmten Tag
    const checkIsRaining = (dayIdx: number, hour: number): boolean => {
        const dayWeather = weather[dayIdx] || [];
        const hourData = dayWeather.find(w => w.hour === hour);
        return hourData ? hourData.isRaining : false;
    };

    // DURCHLAUF 1: Versuche standardmässig exakt 1 Sportart pro Tag zu verteilen
    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
        if (sportsToSchedule.length === 0) break;

        const dayInput = availability[dayIdx];

        // Prüfe freie Fenster (Prio: Abend -> Nachmittag -> Morgen)
        let targetSlot: 'Morgen' | 'Nachmittag' | 'Abend' | null = null;
        let targetHour = 18;

        if (!dayInput.eveningBlocked) { targetSlot = 'Abend'; targetHour = 19; }
        else if (!dayInput.afternoonBlocked) { targetSlot = 'Nachmittag'; targetHour = 14; }
        else if (!dayInput.morningBlocked) { targetSlot = 'Morgen'; targetHour = 7; }

        if (targetSlot) {
            // Finde eine Sportart aus der verbleibenden Liste, die verletzungstechnisch sicher ist
            const sportIndex = sportsToSchedule.findIndex(s => isMuscleSafe(s));

            if (sportIndex !== -1) {
                const sport = sportsToSchedule[sportIndex];
                const isRaining = checkIsRaining(dayIdx, targetHour);

                let env: 'Indoor' | 'Outdoor' = (sport === 'run' || sport === 'bike') && !isRaining ? 'Outdoor' : 'Indoor';
                let note = env === 'Outdoor' ? 'Trockenes Wetter in Winterthur optimal genutzt.' : `Indoor durchgeführt (Sportartbedingt oder wegen Regen).`;

                finalPlan[dayIdx].activities.push({ sport, timeSlot: targetSlot, environment: env, notes: note });
                recentMuscles.push(getMuscleGroup(sport));

                // Aus der Todo-Liste löschen
                sportsToSchedule.splice(sportIndex, 1);
                continue; // Nächster Tag
            }
        }
    }

    // DURCHLAUF 2: Wenn noch Sportarten übrig sind (weil Tage blockiert waren),
    // versuchen wir, diese als ZWEITE Einheit an Tagen einzubauen, die noch freie Slots haben (Doppel-Training)
    if (sportsToSchedule.length > 0) {
        for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
            if (sportsToSchedule.length === 0) break;

            const dayInput = availability[dayIdx];
            const currentDayActs = finalPlan[dayIdx].activities;

            // Nur wenn an dem Tag bereits genau 1 Einheit geplant ist und noch Platz für eine 2. ist
            if (currentDayActs.length === 1 && currentDayActs[0].sport !== 'Rest Day') {

                // Finde heraus, welcher Slot an diesem Tag noch frei ist
                let altSlot: 'Morgen' | 'Nachmittag' | 'Abend' | null = null;
                let altHour = 12;

                if (!dayInput.morningBlocked && currentDayActs[0].timeSlot !== 'Morgen') { altSlot = 'Morgen'; altHour = 7; }
                else if (!dayInput.eveningBlocked && currentDayActs[0].timeSlot !== 'Abend') { altSlot = 'Abend'; altHour = 19; }

                if (altSlot) {
                    // Finde eine verbleibende Sportart, die NICHT dieselbe Muskelgruppe wie das erste Training des Tages nutzt
                    const currentDayMuscle = getMuscleGroup(currentDayActs[0].sport);

                    const duplicateIndex = sportsToSchedule.findIndex(s =>
                        isMuscleSafe(s) && getMuscleGroup(s) !== currentDayMuscle
                    );

                    if (duplicateIndex !== -1) {
                        const sport = sportsToSchedule[duplicateIndex];
                        const isRaining = checkIsRaining(dayIdx, altHour);

                        let env: 'Indoor' | 'Outdoor' = (sport === 'run' || sport === 'bike') && !isRaining ? 'Outdoor' : 'Indoor';

                        currentDayActs.push({
                            sport,
                            timeSlot: altSlot,
                            environment: env,
                            notes: `Doppel-Trainingseinheit! Intelligent kombiniert: Nutzt andere Muskelgruppen als dein erstes Tagestraining.`
                        });

                        recentMuscles.push(getMuscleGroup(sport));
                        sportsToSchedule.splice(duplicateIndex, 1);
                    }
                }
            }
        }
    }

    // DURCHLAUF 3: Auffüllen und Rest-Days deklarieren
    // Jeder Tag, an dem gar nichts reingepasst hat (oder der komplett voll war), wird sauber als Rest Day markiert
    finalPlan.forEach(dayPlan => {
        if (dayPlan.activities.length === 0) {
            dayPlan.activities.push({
                sport: 'Rest Day',
                timeSlot: '-',
                environment: '-',
                notes: 'Strategischer Ruhetag. Garantiert Muskelregeneration und vollen Schlaf.'
            });
        }
    });

    return finalPlan;
};