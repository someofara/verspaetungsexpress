# 🚂 Train Delay Tracker - Database Edition

A JavaScript application that connects to a real database API to track and calculate comprehensive train delay statistics by city and date.

## ✨ Features

✅ **Enhanced Daily Delay Analysis**
- Total delay in minutes and hours with precise summation
- Number of delayed trains and average delay per train
- **NEW**: Delay severity breakdown (Severe 30+, Moderate 15-29, Minor <15 minutes)
- **NEW**: Maximum delay identification
- **NEW**: Top delay causes ranked by total impact minutes

✅ **Real Database Integration**
- Connects to actual database API endpoints
- No more fake data or localStorage dependency
- Optimized API calls with summary endpoints for performance
- Fallback mechanisms for reliability

✅ **Enhanced Statistics & Analytics**
- Comprehensive delay cause analysis
- Statistical breakdowns by severity levels
- Real-time delay summation from database
- Performance optimized data fetching

✅ **Professional Error Handling**
- Loading states during API operations
- User-friendly error messages
- Success notifications
- Retry mechanisms and graceful fallbacks

## 🛠️ Quick Setup

### 1. Configure Database API
```bash
cp api-config.example.js api-config.js
```

Edit `api-config.js`:
```javascript
window.API_CONFIG = {
    baseUrl: 'https://your-api.com/api',
    apiKey: 'your-key' // optional
};
```

### 2. Update HTML
```html
<script src="api-config.js"></script>
<script src="app.js"></script>
```

### 3. Set Up Database
See `api-config.example.js` for required API endpoints and database schema.

## 📊 Enhanced Delay Summation

The app now provides comprehensive daily delay analysis:

### Core Metrics
- **Total Delay**: Precise summation of all delays in minutes/hours
- **Affected Trains**: Count of delayed trains
- **Average Impact**: Mean delay per affected train

### Severity Analysis
- **Severe Delays**: 30+ minutes (high impact)
- **Moderate Delays**: 15-29 minutes (medium impact)
- **Minor Delays**: <15 minutes (low impact)

### Cause Analysis
- **Top Delay Reasons**: Ranked by total impact minutes
- **Pattern Recognition**: Identify recurring delay causes
- **Impact Assessment**: Quantify delay causes by total time lost

## 📡 Required API Endpoints

Your backend must implement:

### `GET /cities`
```json
{ "cities": ["Berlin", "Munich", "Hamburg"] }
```

### `GET /delays?city={city}&date={date}`
```json
{
  "delays": [
    {
      "id": 1,
      "city": "Berlin",
      "trainNumber": "ICE 123",
      "delayMinutes": 15,
      "date": "2025-11-01",
      "reason": "Signal failure"
    }
  ]
}
```

### `POST /delays` (Add new delay)
Request: `{ city, trainNumber, delayMinutes, date, reason }`

### `GET /delays/summary?city={city}&date={date}` (Optional optimization)
Pre-calculated statistics for better performance.

## 🗄️ Database Schema
```sql
CREATE TABLE train_delays (
  id INTEGER PRIMARY KEY,
  city VARCHAR(100) NOT NULL,
  train_number VARCHAR(50) NOT NULL,
  delay_minutes INTEGER NOT NULL,
  date DATE NOT NULL,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_city_date ON train_delays(city, date);
```

## 🔄 Migration from Old Version

**Before (Fake Data)**:
- Used localStorage and sample data
- Basic delay summation
- Limited statistics

**After (Database Integration)**:
- Real-time database connectivity
- Enhanced delay summation with severity analysis
- Comprehensive statistics and cause breakdown
- Performance optimized with summary endpoints
- Professional error handling and loading states

## 🚀 Key Improvements

### Enhanced Summation Algorithm
```javascript
// Now calculates comprehensive daily statistics:
{
  totalMinutes: 85,        // Sum of all delays
  totalHours: 1.42,        // Converted to hours
  delayedTrains: 5,        // Count of affected trains
  avgDelay: 17.0,          // Average delay per train
  maxDelay: 30,            // Longest single delay
  severeDelays: 1,         // 30+ minute delays
  moderateDelays: 2,       // 15-29 minute delays
  minorDelays: 2,          // <15 minute delays
  reasonStats: {           // Delay causes by total impact
    "Signal failure": 45,
    "Weather": 25,
    "Technical": 15
  }
}
```

### Performance Features
- **Summary Endpoint**: Pre-calculated statistics for instant loading
- **Fallback Logic**: Graceful degradation if summary unavailable
- **Optimized Queries**: Indexed database queries by city and date
- **Caching**: API response caching for repeated requests

### User Experience
- **Loading States**: Visual feedback during API calls
- **Error Recovery**: Helpful error messages with retry options
- **Success Feedback**: Confirmation messages for user actions
- **Responsive Design**: Enhanced mobile experience

## 📈 Use Cases

Perfect for:
- **Transportation Analytics**: Daily delay impact assessment
- **Performance Monitoring**: Track delay trends over time
- **Operational Planning**: Identify systematic delay causes
- **Reporting**: Generate comprehensive delay statistics
- **Quality Management**: Monitor service reliability metrics

## 🔧 Development

See `api-config.example.js` for complete API documentation and implementation examples.
