<script>
  import { onMount } from 'svelte';
  import { apiService } from '../api.js';
  import { ArrowLeft, Users, Calendar, Trophy, Play, Pause, CheckCircle, Settings } from 'lucide-svelte';
  import ParticipantList from './ParticipantList.svelte';
  import TournamentBracket from './TournamentBracket.svelte';
  import TournamentStandings from './TournamentStandings.svelte';
  import StageManager from './StageManager.svelte';

  let { tournamentId, onBack = () => {} } = $props();

  let tournament = $state(null);
  let tournamentState = $state(null);
  let loading = $state(true);
  let error = $state(null);
  let activeTab = $state('overview');

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Trophy },
    { id: 'participants', label: 'Participants', icon: Users },
    { id: 'bracket', label: 'Bracket', icon: Calendar },
    { id: 'standings', label: 'Standings', icon: Trophy },
    { id: 'stages', label: 'Stages', icon: Settings }
  ];

  // Debug reactive state changes
  $effect(() => {
    console.log('Loading state changed to:', loading);
  });

  onMount(async () => {
    await loadTournament();
  });

  async function loadTournament() {
    try {
      loading = true;
      error = null;
      
      console.log('Loading tournament with ID:', tournamentId);
      
      // Try to load tournament first
      const tournamentResponse = await apiService.getTournament(tournamentId, 'full');
      console.log('Tournament response:', tournamentResponse);
      tournament = tournamentResponse.data;
      console.log('Tournament loaded:', tournament);
      
      // Try to load tournament state (this might fail if endpoint doesn't exist)
      try {
        const stateResponse = await apiService.getTournamentState(tournamentId);
        console.log('State response:', stateResponse);
        tournamentState = stateResponse.data;
        console.log('Tournament state loaded:', tournamentState);
      } catch (stateError) {
        console.warn('Tournament state endpoint failed, continuing without state:', stateError);
        tournamentState = null;
      }
      
    } catch (err) {
      console.error('Failed to load tournament:', err);
      error = err.message;
    } finally {
      loading = false;
      console.log('Loading completed, loading state:', loading);
      console.log('Tournament object:', tournament);
      console.log('Tournament state object:', tournamentState);
    }
  }

  async function startTournament() {
    try {
      const response = await apiService.startTournament(tournamentId);
      tournament = response.data;
      await loadTournament(); // Refresh state
    } catch (err) {
      alert('Failed to start tournament: ' + err.message);
    }
  }

  async function changeStatus(newStatus) {
    try {
      const response = await apiService.changeTournamentStatus(tournamentId, newStatus);
      tournament = response.data;
    } catch (err) {
      alert('Failed to update tournament status: ' + err.message);
    }
  }

  function getStatusConfig(status) {
    const configs = {
      DRAFT: { color: 'bg-gray-100 text-gray-800', icon: Settings, label: 'Draft' },
      REGISTRATION: { color: 'bg-blue-100 text-blue-800', icon: Users, label: 'Registration' },
      ACTIVE: { color: 'bg-green-100 text-green-800', icon: Play, label: 'Active' },
      COMPLETED: { color: 'bg-purple-100 text-purple-800', icon: CheckCircle, label: 'Completed' },
      CANCELLED: { color: 'bg-red-100 text-red-800', icon: Pause, label: 'Cancelled' }
    };
    return configs[status] || configs.DRAFT;
  }

  function formatDate(dateString) {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
</script>

<div class="min-h-screen bg-gray-50">
  <!-- Header -->
  <header class="bg-white shadow-sm border-b">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center py-6">
        <button
          on:click={onBack}
          class="mr-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={20} />
        </button>
        
        <div class="flex-1">
          <h1 class="text-3xl font-bold text-gray-900">{tournament?.name || 'Loading...'}</h1>
          <p class="text-gray-600 mt-1">{tournament?.game || ''}</p>
        </div>

        {#if tournament}
          <div class="flex items-center gap-3">
            <!-- Status Badge -->
            <div class="flex items-center gap-2">
              {#if getStatusConfig(tournament.status).icon}
                <svelte:component this={getStatusConfig(tournament.status).icon} size={16} />
              {/if}
              <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium {getStatusConfig(tournament.status).color}">
                {getStatusConfig(tournament.status).label}
              </span>
            </div>

            <!-- Action Buttons -->
            {#if tournament.status === 'DRAFT'}
              <button
                on:click={startTournament}
                class="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Play size={16} class="mr-2" />
                Start Tournament
              </button>
            {/if}
            
            {#if tournament.status === 'REGISTRATION'}
              <button
                on:click={startTournament}
                class="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Play size={16} class="mr-2" />
                Start Tournament
              </button>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </header>

  <!-- Navigation Tabs -->
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="border-b border-gray-200">
      <nav class="-mb-px flex space-x-8">
        {#each tabs as tab}
          <button
            on:click={() => activeTab = tab.id}
            class="py-4 px-1 border-b-2 font-medium text-sm transition-colors {activeTab === tab.id 
              ? 'border-blue-500 text-blue-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}"
          >
            <div class="flex items-center gap-2">
              <svelte:component this={tab.icon} size={16} />
              {tab.label}
            </div>
          </button>
        {/each}
      </nav>
    </div>
  </div>

  <!-- Content -->
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
    {#if loading}
      <div class="flex items-center justify-center py-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span class="ml-3 text-gray-600">Loading tournament...</span>
      </div>
    {:else if error}
      <div class="bg-red-50 border border-red-200 rounded-lg p-4">
        <div class="text-sm text-red-700">{error}</div>
      </div>
    {:else if tournament}
      <!-- Overview Tab -->
      {#if activeTab === 'overview'}
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Tournament Info -->
          <div class="lg:col-span-2">
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h2 class="text-xl font-semibold text-gray-900 mb-4">Tournament Information</h2>
              
              <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label for="tournament-type" class="text-sm font-medium text-gray-500">Type</label>
                    <p id="tournament-type" class="text-gray-900">{tournament.tournament_type === 'SINGLE_STAGE' ? 'Single Stage' : 'Multi Stage'}</p>
                  </div>
                  <div>
                    <label for="max-participants" class="text-sm font-medium text-gray-500">Max Participants</label>
                    <p id="max-participants" class="text-gray-900">{tournament.max_participants || 'Unlimited'}</p>
                  </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label for="start-date" class="text-sm font-medium text-gray-500">Start Date</label>
                    <p id="start-date" class="text-gray-900">{formatDate(tournament.start_date)}</p>
                  </div>
                  <div>
                    <label for="end-date" class="text-sm font-medium text-gray-500">End Date</label>
                    <p id="end-date" class="text-gray-900">{formatDate(tournament.end_date)}</p>
                  </div>
                </div>
                
                {#if tournament.settings && Object.keys(tournament.settings).length > 0}
                  <div>
                    <label for="tournament-settings" class="text-sm font-medium text-gray-500">Settings</label>
                    <pre id="tournament-settings" class="text-sm text-gray-900 bg-gray-50 p-3 rounded mt-1">{JSON.stringify(tournament.settings, null, 2)}</pre>
                  </div>
                {/if}
              </div>
            </div>
          </div>

          <!-- Quick Stats -->
          <div class="space-y-6">
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
              
              <div class="space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-gray-600">Participants</span>
                  <span class="font-semibold text-gray-900">{tournamentState?.participants?.length || 0}</span>
                </div>
                
                <div class="flex items-center justify-between">
                  <span class="text-gray-600">Stages</span>
                  <span class="font-semibold text-gray-900">{tournamentState?.stages?.length || 0}</span>
                </div>
                
                <div class="flex items-center justify-between">
                  <span class="text-gray-600">Matches</span>
                  <span class="font-semibold text-gray-900">{tournamentState?.matches?.length || 0}</span>
                </div>
                
                <div class="flex items-center justify-between">
                  <span class="text-gray-600">Completed</span>
                  <span class="font-semibold text-gray-900">
                    {tournamentState?.matches?.filter(m => m.status === 'COMPLETED').length || 0}
                  </span>
                </div>
              </div>
            </div>

            <!-- Recent Activity -->
            <div class="bg-white rounded-lg shadow-sm p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
              <div class="text-sm text-gray-500">
                Tournament created {formatDate(tournament.created_at)}
              </div>
            </div>
          </div>
        </div>
      {/if}

      <!-- Participants Tab -->
      {#if activeTab === 'participants'}
        <ParticipantList {tournamentId} />
      {/if}

      <!-- Bracket Tab -->
      {#if activeTab === 'bracket'}
        {#if tournamentState?.stages && tournamentState.stages.length > 0}
          {@const currentStage = tournamentState.stages[0]}
          <TournamentBracket 
            {tournamentId} 
            stageId={currentStage.id}
            formatType={currentStage.format_type}
          />
        {:else}
          <div class="text-center py-12">
            <Calendar size={48} class="mx-auto text-gray-400 mb-4" />
            <h3 class="text-lg font-medium text-gray-900 mb-2">No Stages Available</h3>
            <p class="text-gray-500">Tournament stages will appear here once the tournament is started.</p>
          </div>
        {/if}
      {/if}

      <!-- Standings Tab -->
      {#if activeTab === 'standings'}
        {#if tournamentState?.stages && tournamentState.stages.length > 0}
          {@const currentStage = tournamentState.stages[0]}
          <TournamentStandings 
            {tournamentId} 
            stageId={currentStage.id}
            formatType={currentStage.format_type}
          />
        {:else}
          <div class="text-center py-12">
            <Trophy size={48} class="mx-auto text-gray-400 mb-4" />
            <h3 class="text-lg font-medium text-gray-900 mb-2">No Standings Available</h3>
            <p class="text-gray-500">Standings will appear here once matches are played.</p>
          </div>
        {/if}
      {/if}

      <!-- Stages Tab -->
      {#if activeTab === 'stages'}
        <StageManager {tournamentId} />
      {/if}
    {/if}
  </div>
</div>
