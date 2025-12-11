# GLOF Monitoring Dashboard

A modern, interactive glacial lake outburst flood (GLOF) visualization dashboard for the Hindu Kush Himalaya region, built with SvelteKit 5 and TailwindCSS.

## Features

### 🗺️ Interactive Map
- OpenLayers-based map displaying GLOF events as interactive points
- Color-coded severity indicators based on lives lost
- Clickable points with detailed event information
- Real-time filtering synchronized with other components

### 📊 Analytical Charts
- **Events by Decade**: Bar chart showing temporal distribution
- **Events by Country**: Doughnut chart of geographic distribution
- **Events by Lake Type**: Pie chart of lake type classification
- **Historical Trends**: Line chart with dual y-axis for events and impact

### 📈 Statistical Infographics
- Comprehensive impact statistics (lives lost, injured, displaced)
- Geographic impact analysis
- Risk assessment with severity levels
- Key insights and temporal patterns

### ⏰ Time Range Control
- Interactive time slider with decade selection
- Preset range buttons for quick filtering
- Real-time synchronization across all components

### 🔍 Multi-Criteria Filtering
- Country-based filtering
- Regional filtering
- Lake type filtering
- Severity level filtering
- Real-time updates across all visualizations

### 📝 Event Reporting
- User-friendly form for reporting new GLOF events
- Comprehensive data collection (location, impact, infrastructure)
- Form validation and submission handling

### 📚 References Section
- Scientific literature citations
- Data source documentation
- Methodology explanation
- Citation guidelines

## Technical Stack

- **Framework**: SvelteKit 5 (latest version)
- **Styling**: TailwindCSS with modern, clean design
- **Icons**: Lucide/Svelte icons
- **Maps**: OpenLayers integration
- **Charts**: Chart.js for data visualization
- **Data Processing**: Papa Parse for CSV handling
- **TypeScript**: Full type safety

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd glof-hma
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Data Structure

The dashboard uses a comprehensive CSV dataset (`HMAGLOF.csv`) containing:

- **Event Identification**: GF_ID, Year, Lake/Glacier names
- **Location Data**: Coordinates, elevation, country, region
- **Event Details**: Lake type, impact type, drivers, mechanisms
- **Impact Assessment**: Lives lost, injured, displaced populations
- **Infrastructure Impact**: Residential/commercial damage, agricultural impact
- **References**: Scientific citations and source materials

## Component Architecture

```
src/
├── lib/
│   ├── components/
│   │   ├── MapComponent.svelte      # OpenLayers map with GLOF points
│   │   ├── ChartsComponent.svelte   # Analytical charts and visualizations
│   │   ├── InfographicsPanel.svelte # Statistical summaries and insights
│   │   ├── TimeSlider.svelte        # Time range control
│   │   ├── FilterPanel.svelte       # Multi-criteria filtering
│   │   ├── EventForm.svelte         # New event reporting form
│   │   └── ReferencesSection.svelte # Citations and methodology
│   └── data/
│       └── glofData.ts              # Data management and processing
└── routes/
    ├── +layout.svelte               # Main layout wrapper
    └── +page.svelte                 # Dashboard main page
```

## Key Features

### Responsive Design
- Mobile-first approach with responsive grid layouts
- Touch-friendly interactions for mobile devices
- Adaptive component sizing

### Accessibility
- Keyboard navigation support
- ARIA labels and semantic HTML
- High contrast color schemes
- Screen reader compatibility

### Performance
- Efficient client-side data processing
- Lazy loading of map tiles
- Optimized chart rendering
- Minimal bundle size

### Data Visualization
- Interactive map with zoom/pan controls
- Multiple chart types for different data perspectives
- Color-coded severity indicators
- Real-time filtering and updates

## Usage

1. **Explore the Map**: Click on GLOF event points to view detailed information
2. **Filter Data**: Use the time slider and filter panel to narrow down events
3. **Analyze Trends**: Switch to the Analytics tab to view charts and trends
4. **Review Statistics**: Check the Statistics tab for comprehensive insights
5. **Report Events**: Use the "Report Event" button to submit new GLOF events
6. **Access References**: View the References tab for citations and methodology

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run check` - Run type checking
- `npm run lint` - Run linting

### Adding New Features

1. Create new components in `src/lib/components/`
2. Update the data manager in `src/lib/data/glofData.ts` for new data fields
3. Add new routes in `src/routes/` if needed
4. Update the main page to include new components

## Data Sources

The dashboard integrates data from multiple sources:

- ICIMOD GLOF Database
- Scientific literature and research papers
- Historical records and documentation
- Satellite imagery analysis
- Field surveys and reports

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is developed for ICIMOD (International Centre for Integrated Mountain Development) and follows their data sharing and usage policies.

## Support

For technical support or data inquiries:
- Email: data@icimod.org
- Website: https://www.icimod.org

## Acknowledgments

- ICIMOD for providing the GLOF database
- Scientific community for research and documentation
- Open source libraries and frameworks used in this project