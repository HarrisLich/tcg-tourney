<script>
  import { createEventDispatcher } from 'svelte';
  import { apiService } from '../api.js';
  import { Calendar, Users, Trophy, Play, Pause, CheckCircle, XCircle, Edit, Trash2, Eye } from 'lucide-svelte';

  const dispatch = createEventDispatcher();

  let { tournament } = $props();

  const statusConfig = {
    DRAFT: { color: 'bg-gray-100 text-gray-800', icon: Edit, label: 'Draft' },
    REGISTRATION: { color: 'bg-blue-100 text-blue-800', icon: Users, label: 'Registration' },
    ACTIVE: { color: 'bg-green-100 text-green-800', icon: Play, label: 'Active' },
    COMPLETED: { color: 'bg-purple-100 text-purple-800', icon: CheckCircle, label: 'Completed' },
    CANCELLED: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Cancelled' }
  };

  const tournamentTypes = {
    SINGLE_STAGE: 'Single Stage',
    MULTI_STAGE: 'Multi Stage'
  };

  function formatDate(dateString) {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function getStatusConfig(status) {
    return statusConfig[status] || statusConfig.DRAFT;
  }

  function viewTournament() {
    dispatch('view', { tournamentId: tournament.id });
  }

  async function deleteTournament() {
    if (confirm(`Are you sure you want to delete "${tournament.name}"? This action cannot be undone.`)) {
      try {
        await apiService.deleteTournament(tournament.id);
        dispatch('deleted', { tournamentId: tournament.id });
      } catch (error) {
        alert('Failed to delete tournament: ' + error.message);
      }
    }
  }

  async function startTournament() {
    try {
      const response = await apiService.startTournament(tournament.id);
      dispatch('updated', { tournament: response.data });
    } catch (error) {
      alert('Failed to start tournament: ' + error.message);
    }
  }

  async function changeStatus(newStatus) {
    try {
      const response = await apiService.changeTournamentStatus(tournament.id, newStatus);
      dispatch('updated', { tournament: response.data });
    } catch (error) {
      alert('Failed to update tournament status: ' + error.message);
    }
  }
</script>

<div class="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-200">
  <!-- Header -->
  <div class="p-6 border-b border-gray-200">
    <div class="flex items-start justify-between">
      <div class="flex-1">
        <h3 class="text-lg font-semibold text-gray-900 mb-2">{tournament.name}</h3>
        <p class="text-sm text-gray-600 mb-3">{tournament.game || 'No game specified'}</p>
        
        <!-- Status Badge -->
        <div class="flex items-center gap-2 mb-3">
          {#if getStatusConfig(tournament.status).icon}
            <svelte:component this={getStatusConfig(tournament.status).icon} size={16} />
          {/if}
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium {getStatusConfig(tournament.status).color}">
            {getStatusConfig(tournament.status).label}
          </span>
        </div>
      </div>
      
      <!-- Actions Menu -->
      <div class="flex items-center gap-2">
        <button
          on:click={viewTournament}
          class="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          title="View Tournament"
        >
          <Eye size={16} />
        </button>
        
        {#if tournament.status === 'DRAFT'}
          <button
            on:click={startTournament}
            class="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
            title="Start Tournament"
          >
            <Play size={16} />
          </button>
        {/if}
        
        <button
          on:click={deleteTournament}
          class="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title="Delete Tournament"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  </div>

  <!-- Content -->
  <div class="p-6">
    <!-- Tournament Details -->
    <div class="space-y-3 mb-4">
      <div class="flex items-center text-sm text-gray-600">
        <Trophy size={16} class="mr-2" />
        <span>{tournamentTypes[tournament.tournament_type] || tournament.tournament_type}</span>
      </div>
      
      <div class="flex items-center text-sm text-gray-600">
        <Users size={16} class="mr-2" />
        <span>{tournament.participant_count || 0} participants</span>
        {#if tournament.max_participants}
          <span class="text-gray-400 ml-1">/ {tournament.max_participants}</span>
        {/if}
      </div>
      
      <div class="flex items-center text-sm text-gray-600">
        <Calendar size={16} class="mr-2" />
        <span>Starts: {formatDate(tournament.start_date)}</span>
      </div>
      
      {#if tournament.end_date}
        <div class="flex items-center text-sm text-gray-600">
          <Calendar size={16} class="mr-2" />
          <span>Ends: {formatDate(tournament.end_date)}</span>
        </div>
      {/if}
    </div>

    <!-- Quick Actions -->
    <div class="flex flex-wrap gap-2">
      {#if tournament.status === 'DRAFT'}
        <button
          on:click={() => changeStatus('REGISTRATION')}
          class="px-3 py-1.5 text-xs bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 transition-colors"
        >
          Open Registration
        </button>
      {/if}
      
      {#if tournament.status === 'REGISTRATION'}
        <button
          on:click={startTournament}
          class="px-3 py-1.5 text-xs bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors"
        >
          Start Tournament
        </button>
      {/if}
      
      {#if tournament.status === 'ACTIVE'}
        <button
          on:click={() => changeStatus('COMPLETED')}
          class="px-3 py-1.5 text-xs bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200 transition-colors"
        >
          Complete Tournament
        </button>
      {/if}
      
      {#if tournament.status !== 'CANCELLED' && tournament.status !== 'COMPLETED'}
        <button
          on:click={() => changeStatus('CANCELLED')}
          class="px-3 py-1.5 text-xs bg-red-100 text-red-700 rounded-md hover:bg-red-200 transition-colors"
        >
          Cancel
        </button>
      {/if}
    </div>
  </div>

  <!-- Footer -->
  <div class="px-6 py-3 bg-gray-50 rounded-b-lg">
    <div class="flex items-center justify-between text-xs text-gray-500">
      <span>Created {formatDate(tournament.created_at)}</span>
      <span>ID: {tournament.id}</span>
    </div>
  </div>
</div>