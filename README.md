# CivicPulse - Grievance Dashboard

A modern, interactive dashboard for analyzing and managing civic grievances with AI-powered insights.

## Features

- **Interactive Dashboard**: Real-time statistics and visualizations
- **AI Analysis**: Automated pattern detection and keyword extraction
- **Data Visualization**: Bar charts, pie charts, and ward-wise breakdowns
- **CSV Import**: Upload and analyze grievance data
- **Responsive Design**: Works on desktop and mobile devices

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
Grivence_cell/
├── src/
│   ├── App.jsx          # Main dashboard component
│   ├── main.jsx         # React entry point
│   └── index.css        # Tailwind CSS styles
├── index.html           # HTML template
├── package.json         # Dependencies and scripts
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration
└── postcss.config.js    # PostCSS configuration
```

## Technologies Used

- **React 18** - UI framework
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **Recharts** - Data visualization
- **Lucide React** - Icons

## Usage

1. **Dashboard Tab**: View overview statistics, charts, and AI snapshot
2. **AI Insights Tab**: Detailed AI analysis with keyword extraction and urgency detection
3. **Data Records Tab**: View all grievance records in a table format
4. **CSV Upload**: Use the sidebar to upload CSV files (currently simulated)

## License

MIT

