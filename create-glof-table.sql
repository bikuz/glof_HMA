-- Create GLOF_Events table for the GLOF HMA application
-- Run this script in your MSSQL Server database

USE [dbGLOF_HMA];
GO

-- Drop table if it exists
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'GLOF_Events')
BEGIN
    DROP TABLE [GLOF_Events];
    PRINT 'Existing GLOF_Events table dropped.';
END
GO

-- Create the GLOF_Events table
CREATE TABLE [GLOF_Events] (
    [GF_ID] INT IDENTITY(1,1) PRIMARY KEY,
    [Year_approx] NVARCHAR(50),
    [Year_exact] INT,
    [Month] INT,
    [Day] INT,
    [Lake_name] NVARCHAR(MAX),
    [Glacier_name] NVARCHAR(MAX),
    [G_ID] NVARCHAR(MAX),
    [Lat_lake] FLOAT,
    [Lon_lake] FLOAT,
    [Elev_lake] FLOAT,
    [Lat_impact] FLOAT,
    [Lon_impact] FLOAT,
    [Elev_impact] FLOAT,
    [Impact_type] NVARCHAR(MAX),
    [Lake_type] NVARCHAR(MAX),
    [Region_RGI] NVARCHAR(MAX),
    [Region_HiMAP] INT,
    [Country] NVARCHAR(MAX),
    [Province] NVARCHAR(MAX),
    [River_Basin] NVARCHAR(MAX),
    [Driver_lake] NVARCHAR(MAX),
    [Driver_GLOF] NVARCHAR(MAX),
    [Mechanism] NVARCHAR(MAX),
    [Area] FLOAT,
    [Volume] FLOAT,
    [Discharge_water] FLOAT,
    [Discharge_solid] FLOAT,
    [Impact] NVARCHAR(MAX),
    [Lives_total] INT,
    [Lives_male] INT,
    [Lives_female] INT,
    [Lives_disabilities] INT,
    [Injured_total] INT,
    [Injured_male] INT,
    [Injured_female] INT,
    [Injured_disabilities] INT,
    [Displaced_total] INT,
    [Displaced_male] INT,
    [Displaced_female] INT,
    [Displaced_disabilities] INT,
    [Livestock] INT,
    [Residential_destroyed] INT,
    [Commerical_destroyed] INT,
    [Residential_damaged] INT,
    [Commerical_damaged] INT,
    [Infra] NVARCHAR(MAX),
    [Agricultural] FLOAT,
    [Hydropower] FLOAT,
    [Econ_damage] FLOAT,
    [Sat_evidence] NVARCHAR(MAX),
    [Ref_scientific] NVARCHAR(MAX),
    [Ref_scientific_full] NVARCHAR(MAX),
    [Ref_author] NVARCHAR(MAX),
    [Ref_title] NVARCHAR(MAX),
    [Ref_journal] NVARCHAR(MAX),
    [Ref_doi] NVARCHAR(512),
    [Ref_other] NVARCHAR(MAX),
    [Remarks] NVARCHAR(MAX)
);
GO

PRINT 'GLOF_Events table created successfully!';
GO

-- Create indexes only on fixed-length columns
CREATE INDEX IX_GLOF_Events_Region ON [GLOF_Events] ([Region_HiMAP]);
CREATE INDEX IX_GLOF_Events_Year ON [GLOF_Events] ([Year_exact]);
GO

PRINT 'Indexes created successfully!';
GO

-- Create Reported_Events table for public reports
IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'Reported_Events')
BEGIN
    DROP TABLE [Reported_Events];
    PRINT 'Existing Reported_Events table dropped.';
END
GO

CREATE TABLE [Reported_Events] (
    [Report_ID] INT IDENTITY(1,1) PRIMARY KEY,
    [Year] INT,
    [Month] INT,
    [Day] INT,
    [Lake_name] NVARCHAR(MAX),
    [Glacier_name] NVARCHAR(MAX),
    [Lake_latitude] FLOAT,
    [Lake_longitude] FLOAT,
    [Lake_elevation] FLOAT,
    [Lake_type] NVARCHAR(MAX),
    [River_Basin] NVARCHAR(MAX),
    [Country] NVARCHAR(MAX),
    [Province_State] NVARCHAR(MAX),
    [GLOF_driver] NVARCHAR(MAX),
    [Lake_breach_mechanism] NVARCHAR(MAX),
    [Lives_lost_total] INT,
    [Injured_total] INT,
    [Displaced_total] INT,
    [Infrastructure_damage] FLOAT,
    [Economic_loss_currency] FLOAT,
    [Ref_author] NVARCHAR(MAX),
    [Ref_title] NVARCHAR(MAX),
    [Ref_journal] NVARCHAR(MAX),
    [Ref_doi] NVARCHAR(512),
    [Remarks] NVARCHAR(MAX),
    [Reported_date] DATETIME DEFAULT GETDATE(),
    [Status] NVARCHAR(20) DEFAULT 'Pending',
    [Verified] BIT DEFAULT 0
);
GO

PRINT 'Reported_Events table created successfully!';
GO

-- Create indexes for Reported_Events table (only on fixed-length columns)
CREATE INDEX IX_Reported_Events_Year ON [Reported_Events] ([Year]);
CREATE INDEX IX_Reported_Events_Status ON [Reported_Events] ([Status]);
CREATE INDEX IX_Reported_Events_ReportedDate ON [Reported_Events] ([Reported_date]);
GO

PRINT 'Reported_Events indexes created successfully!';
GO
