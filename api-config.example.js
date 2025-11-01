// API Configuration Example
// Copy this file to api-config.js and update with your actual API details

const API_CONFIG = {
    // Your database API base URL
    baseUrl: 'http://localhost:3001/api', // or 'https://yourdomain.com/api'

    // Optional API key for authentication
    apiKey: 'your-api-key-here', // or leave empty if no auth required

    // API Endpoints (relative to baseUrl)
    endpoints: {
        // Cities endpoint - should return: { cities: ["Berlin", "Munich", "Hamburg"] }
        cities: '/cities',

        // Delays endpoint with query params:
        // GET /delays?city=Berlin&date=2025-11-01
        // Should return: { delays: [{ id, city, trainNumber, delayMinutes, date, reason }] }
        delays: '/delays',

        // Summary endpoint (optional, for performance):
        // GET /delays/summary?city=Berlin&date=2025-11-01
        // Should return: { summary: { totalMinutes, totalHours, delayedTrains, avgDelay, maxDelay, minDelay, severeDelays, moderateDelays, minorDelays, reasonStats } }
        summary: '/delays/summary',

        // Date range endpoint (optional):
        // GET /delays/range?city=Berlin&start=2025-11-01&end=2025-11-07
        // Should return: { delays: [...] }
        dateRange: '/delays/range'
    }
};

// Expected API Response Formats:

// 1. GET /cities
// {
//   "cities": ["Berlin", "Munich", "Hamburg", "Frankfurt"]
// }

// 2. GET /delays?city=Berlin&date=2025-11-01
// {
//   "delays": [
//     {
//       "id": 1,
//       "city": "Berlin",
//       "trainNumber": "ICE 123",
//       "delayMinutes": 15,
//       "date": "2025-11-01",
//       "reason": "Signal failure"
//     }
//   ]
// }

// 3. POST /delays (add new delay)
// Request body: { city, trainNumber, delayMinutes, date, reason }
// Response: { id: 123, city, trainNumber, delayMinutes, date, reason }

// 4. GET /delays/summary?city=Berlin&date=2025-11-01 (optional optimization)
// {
//   "summary": {
//     "totalMinutes": 85,
//     "totalHours": 1.42,
//     "delayedTrains": 5,
//     "avgDelay": 17.0,
//     "maxDelay": 30,
//     "minDelay": 5,
//     "severeDelays": 1,
//     "moderateDelays": 2,
//     "minorDelays": 2,
//     "reasonStats": {
//       "Signal failure": 45,
//       "Weather conditions": 25,
//       "Technical issue": 15
//     }
//   }
// }

// Database Schema Recommendation:
// CREATE TABLE train_delays (
//   id INTEGER PRIMARY KEY AUTOINCREMENT,
//   city VARCHAR(100) NOT NULL,
//   train_number VARCHAR(50) NOT NULL,
//   delay_minutes INTEGER NOT NULL,
//   date DATE NOT NULL,
//   reason VARCHAR(255),
//   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
// );

// For better performance, add these indexes:
// CREATE INDEX idx_city_date ON train_delays(city, date);
// CREATE INDEX idx_date ON train_delays(date);