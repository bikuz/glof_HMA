# Database Setup Instructions

## MSSQL Server Connection

This application has been configured to connect to an MSSQL Server database with the following settings:

- **Server**: 192.168.10.76
- **Database**: dbGLOF_HMA
- **User**: cry
- **Password**: **** (replace with actual password)
- **Port**: 1433

## Configuration Files

### 1. Environment Variables
The database connection settings are now stored in environment variables. The application reads from a `.env` file:

- Copy `.env.example` to `.env`
- Update the values in `.env` with your actual database credentials
- The `.env` file is gitignored for security

### 2. Database Service
The `DatabaseService` class in `src/lib/services/databaseService.ts` handles all database operations including:
- Connection management
- Data retrieval
- Filtering and analytics
- Statistics calculation

### 3. Data Manager Integration
The `GLOFDataManager` in `src/lib/data/glofData.ts` has been updated to:
- Connect to the database on startup
- Fall back to CSV data if database connection fails
- Use database for filtering and analytics when available

## Database Schema Requirements

The application expects a table named `GLOF_Events` with the following structure (matching the CSV columns):

```sql
CREATE TABLE GLOF_Events (
  GF_ID NVARCHAR(50),
  Year_approx NVARCHAR(10),
  Year_exact NVARCHAR(10),
  Month NVARCHAR(10),
  Day NVARCHAR(10),
  Lake_name NVARCHAR(255),
  Glacier_name NVARCHAR(255),
  GL_ID NVARCHAR(50),
  LakeDB_ID NVARCHAR(50),
  G_ID NVARCHAR(50),
  Lat_lake NVARCHAR(20),
  Lon_lake NVARCHAR(20),
  Elev_lake NVARCHAR(20),
  Lat_impact NVARCHAR(20),
  Lon_impact NVARCHAR(20),
  Elev_impact NVARCHAR(20),
  Impact_type NVARCHAR(100),
  Lake_type NVARCHAR(100),
  Transboundary NVARCHAR(10),
  Repeat NVARCHAR(10),
  Region_RGI NVARCHAR(100),
  Region_HiMAP NVARCHAR(100),
  Country NVARCHAR(100),
  Province NVARCHAR(100),
  River_Basin NVARCHAR(100),
  Driver_lake NVARCHAR(100),
  Driver_GLOF NVARCHAR(100),
  Mechanism NVARCHAR(100),
  Area NVARCHAR(20),
  Volume NVARCHAR(20),
  Discharge_water NVARCHAR(20),
  Discharge_solid NVARCHAR(20),
  Impact NVARCHAR(100),
  Lives_total NVARCHAR(10),
  Lives_male NVARCHAR(10),
  Lives_female NVARCHAR(10),
  Lives_disabilities NVARCHAR(10),
  Injured_total NVARCHAR(10),
  Injured_male NVARCHAR(10),
  Injured_female NVARCHAR(10),
  Injured_disabilities NVARCHAR(10),
  Displaced_total NVARCHAR(10),
  Displaced_male NVARCHAR(10),
  Displaced_female NVARCHAR(10),
  Displaced_disabilities NVARCHAR(10),
  Livestock NVARCHAR(20),
  Residential_destroyed NVARCHAR(20),
  Commerical_destroyed NVARCHAR(20),
  Residential_damaged NVARCHAR(20),
  Commerical_damaged NVARCHAR(20),
  Infra NVARCHAR(20),
  Agricultural NVARCHAR(20),
  Hydropower NVARCHAR(20),
  Econ_damage NVARCHAR(20),
  Sat_evidence NVARCHAR(100),
  Ref_scientific NVARCHAR(255),
  Ref_scientific_full NVARCHAR(500),
  Ref_other NVARCHAR(255),
  Remarks NVARCHAR(1000)
);
```

## Testing the Connection

1. **Create your `.env` file**:
   ```bash
   copy .env.example .env
   ```

2. **Update the `.env` file** with your actual database credentials:
   ```
   DB_SERVER=192.168.10.76
   DB_DATABASE=dbGLOF_HMA
   DB_USER=database_user
   DB_PASSWORD=your_actual_password_here
   DB_PORT=1433
   DB_ENCRYPT=true
   DB_TRUST_SERVER_CERTIFICATE=true
   ```

3. **Start the application**: The app will automatically try to connect to the database
4. **Check the console**: Look for connection success/failure messages
5. **Fallback behavior**: If database is unavailable, the app will use CSV data

## Features

### Database Integration Benefits
- **Performance**: Database queries are faster than client-side filtering
- **Scalability**: Can handle larger datasets efficiently
- **Real-time Data**: Always up-to-date information from the database
- **Fallback**: Graceful degradation to CSV if database is unavailable

### Supported Operations
- Data loading and filtering
- Statistics calculation
- Analytics by year, country, and lake type
- Filter options retrieval

## Troubleshooting

### Common Issues
1. **Connection Timeout**: Check network connectivity to the server
2. **Authentication Failed**: Verify username and password
3. **Database Not Found**: Ensure the database `dbGLOF_HMA` exists
4. **Table Not Found**: Ensure the `GLOF_Events` table exists with proper schema

### Debug Mode
Enable debug logging by checking the browser console for database connection messages.
