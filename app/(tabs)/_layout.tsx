import { Stack } from 'expo-router';
import { WorkoutProvider } from '@/context/WorkoutContext';

export default function RootLayout() {
    return (
        <WorkoutProvider>
            <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="add-workout" options={{ presentation: 'modal', title: 'Training erfassen' }} />
            </Stack>
        </WorkoutProvider>
    );
}