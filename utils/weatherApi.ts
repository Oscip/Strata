// utils/weatherService.ts

export interface HourlyWeather {
    hour: number;
    isRaining: boolean;
}

export interface WeeklyWeatherForecast {
    [dayIndex: number]: HourlyWeather[];
}

export const fetchWinterthurWeather = async (): Promise<WeeklyWeatherForecast> => {
    const LAT = "47.5009";
    const LON = "8.7261";
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&hourly=precipitation&timezone=auto`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        const forecast: WeeklyWeatherForecast = {};

        for (let day = 0; day < 7; day++) {
            forecast[day] = [];
            for (let hour = 0; hour < 24; hour++) {
                const index = day * 24 + hour;
                const precipitation = data.hourly.precipitation[index] || 0;
                forecast[day].push({ hour, isRaining: precipitation > 0.3 });
            }
        }
        return forecast;
    } catch (error) {
        const fallback: WeeklyWeatherForecast = {};
        for (let day = 0; day < 7; day++) {
            fallback[day] = Array.from({ length: 24 }, (_, i) => ({ hour: i, isRaining: false }));
        }
        return fallback;
    }
};