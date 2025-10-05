# TCG Tournament Manager - Frontend

A modern, responsive SvelteJS frontend for managing TCG tournaments with a beautiful and intuitive user interface.

## Features

- **Tournament Dashboard**: View all tournaments with filtering and search
- **Tournament Creation**: Easy-to-use modal for creating new tournaments
- **Tournament Management**: Full CRUD operations for tournaments
- **Participant Management**: Add, remove, and manage tournament participants
- **Status Management**: Change tournament status (Draft → Registration → Active → Completed)
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Real-time Updates**: Live updates when tournaments are modified
- **Modern UI**: Clean, professional design with Tailwind CSS

## Tech Stack

- **Svelte 5**: Modern reactive framework
- **Vite**: Fast build tool and dev server
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide Svelte**: Beautiful icon library
- **Fetch API**: For backend communication

## Project Structure

```
client/
├── src/
│   ├── lib/
│   │   ├── api.js                    # API service layer
│   │   └── components/
│   │       ├── TournamentDashboard.svelte    # Main dashboard
│   │       ├── TournamentCard.svelte         # Tournament card component
│   │       ├── TournamentDetail.svelte       # Tournament detail view
│   │       ├── CreateTournamentModal.svelte # Create tournament modal
│   │       ├── ParticipantList.svelte       # Participant management
│   │       ├── AddParticipantModal.svelte   # Add participant modal
│   │       ├── MatchBracket.svelte           # Match bracket (placeholder)
│   │       └── StageManager.svelte          # Stage management (placeholder)
│   ├── App.svelte                    # Main app component
│   ├── app.css                       # Global styles with Tailwind
│   └── main.js                       # App entry point
├── package.json                      # Dependencies and scripts
├── tailwind.config.js               # Tailwind configuration
├── postcss.config.js                # PostCSS configuration
└── vite.config.js                   # Vite configuration
```

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Backend server running on port 3001

### Installation

1. Navigate to the client directory:
   ```bash
   cd client
   ```

2. Create a `.env` file with your API configuration:
   ```bash
   echo "VITE_API_BASE_URL=http://localhost:3001" > .env
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## API Integration

The frontend communicates with the backend API through the `api.js` service layer, which provides methods for:

- **Tournaments**: Create, read, update, delete tournaments
- **Participants**: Manage tournament participants
- **Matches**: Handle match results and status
- **Stages**: Manage tournament stages

All API calls are centralized in the service layer for easy maintenance and testing.

## Key Components

### TournamentDashboard
The main dashboard that displays all tournaments in a responsive grid layout with:
- Search and filtering capabilities
- Tournament creation button
- Real-time updates
- Empty state handling

### TournamentCard
Individual tournament cards showing:
- Tournament information (name, game, dates)
- Status badges with appropriate colors
- Quick action buttons
- Participant count and limits

### TournamentDetail
Detailed tournament view with tabs for:
- Overview with tournament stats
- Participant management
- Match bracket (placeholder)
- Stage management (placeholder)

### Participant Management
Full participant lifecycle management:
- Add new participants
- Search and filter participants
- Remove participants
- View participant details and metadata

## Styling

The application uses Tailwind CSS for styling with:
- Responsive design patterns
- Consistent color scheme
- Modern component styling
- Smooth transitions and hover effects
- Professional typography

## Future Enhancements

- **Match Bracket Visualization**: Interactive tournament brackets
- **Real-time Updates**: WebSocket integration for live updates
- **Advanced Filtering**: More sophisticated search and filter options
- **Tournament Templates**: Pre-configured tournament setups
- **Export Features**: Export tournament data and results
- **Mobile App**: React Native or PWA version

## Development

The codebase follows modern Svelte best practices:
- Component-based architecture
- Reactive state management
- Event-driven communication
- Clean separation of concerns
- TypeScript-ready structure

## Contributing

1. Follow the existing code style
2. Use meaningful component and variable names
3. Add comments for complex logic
4. Test all functionality before submitting
5. Ensure responsive design works on all screen sizes