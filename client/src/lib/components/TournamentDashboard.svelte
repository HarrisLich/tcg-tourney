<script>
  import { onMount } from 'svelte';
  import { apiService } from '../api.js';
  import TournamentCard from './TournamentCard.svelte';
  import CreateTournamentModal from './CreateTournamentModal.svelte';
  import TournamentDetail from './TournamentDetail.svelte';
  import { Plus, Search, Filter } from 'lucide-svelte';

  let tournaments = [];
  let loading = true;
  let error = null;
  let showCreateModal = false;
  let selectedTournamentId = null;
  let searchQuery = '';
  let statusFilter = '';
  let gameFilter = '';

  const tournamentStatuses = [
    { value: '', label: 'All Statuses' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'REGISTRATION', label: 'Registration' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'COMPLETED', label: 'Completed' },
    { value: 'CANCELLED', label: 'Cancelled' }
  ];

  const games = [
    { value: '', label: 'All Games' },
    { value: 'Magic: The Gathering', label: 'Magic: The Gathering' },
    { value: 'Pokemon', label: 'Pokemon' },
    { value: 'Yu-Gi-Oh!', label: 'Yu-Gi-Oh!' },
    { value: 'Flesh and Blood', label: 'Flesh and Blood' },
    { value: 'Digimon', label: 'Digimon' }
  ];

  onMount(async () => {
    await loadTournaments();
  });

  async function loadTournaments() {
    try {
      loading = true;
      error = null;
      
      const filters = {};
      if (searchQuery) filters.search = searchQuery;
      if (statusFilter) filters.status = statusFilter;
      if (gameFilter) filters.game = gameFilter;

      const response = await apiService.getTournaments(filters);
      tournaments = response.data || [];
    } catch (err) {
      error = err.message;
      console.error('Failed to load tournaments:', err);
    } finally {
      loading = false;
    }
  }

  async function handleTournamentCreated(tournament) {
    tournaments = [tournament, ...tournaments];
    showCreateModal = false;
  }

  async function handleTournamentDeleted(tournamentId) {
    tournaments = tournaments.filter(t => t.id !== tournamentId);
  }

  async function handleTournamentUpdated(updatedTournament) {
    tournaments = tournaments.map(t => 
      t.id === updatedTournament.id ? updatedTournament : t
    );
  }

  function handleViewTournament(event) {
    console.log('View tournament event:', event);
    console.log('Tournament ID from event:', event.detail.tournamentId);
    selectedTournamentId = event.detail.tournamentId;
    console.log('Selected tournament ID set to:', selectedTournamentId);
  }

  function handleBackToList() {
    selectedTournamentId = null;
  }

  function handleSearch() {
    loadTournaments();
  }

  function handleFilterChange() {
    loadTournaments();
  }
</script>

<svelte:head>
  <title>TCG Tournament Manager</title>
</svelte:head>

{#if selectedTournamentId}
  <TournamentDetail 
    tournamentId={selectedTournamentId} 
    onBack={handleBackToList}
  />
{:else}
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <header class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between items-center py-6">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">TCG Tournament Manager</h1>
            <p class="text-gray-600 mt-1">Manage your trading card game tournaments</p>
          </div>
          <button
            on:click={() => showCreateModal = true}
            class="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} class="mr-2" />
            Create Tournament
          </button>
        </div>
      </div>
    </header>

    <!-- Filters and Search -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div class="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <!-- Search -->
          <div class="relative">
            <Search size={20} class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              bind:value={searchQuery}
              on:keydown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search tournaments..."
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <!-- Status Filter -->
          <select
            bind:value={statusFilter}
            on:change={handleFilterChange}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {#each tournamentStatuses as status}
              <option value={status.value}>{status.label}</option>
            {/each}
          </select>

          <!-- Game Filter -->
          <select
            bind:value={gameFilter}
            on:change={handleFilterChange}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {#each games as game}
              <option value={game.value}>{game.label}</option>
            {/each}
          </select>

          <!-- Search Button -->
          <button
            on:click={handleSearch}
            class="inline-flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <Search size={20} class="mr-2" />
            Search
          </button>
        </div>
      </div>

      <!-- Error Message -->
      {#if error}
        <div class="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div class="flex">
            <div class="ml-3">
              <h3 class="text-sm font-medium text-red-800">Error</h3>
              <div class="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      {/if}

      <!-- Loading State -->
      {#if loading}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {#each Array(6) as _}
            <div class="bg-white rounded-lg shadow-sm p-6 animate-pulse">
              <div class="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div class="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div class="h-3 bg-gray-200 rounded w-2/3"></div>
            </div>
          {/each}
        </div>
      {:else if tournaments.length === 0}
        <!-- Empty State -->
        <div class="text-center py-12">
          <div class="mx-auto h-24 w-24 text-gray-400 mb-4">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 class="text-lg font-medium text-gray-900 mb-2">No tournaments found</h3>
          <p class="text-gray-500 mb-6">
            {#if searchQuery || statusFilter || gameFilter}
              Try adjusting your search criteria or create a new tournament.
            {:else}
              Get started by creating your first tournament.
            {/if}
          </p>
          <button
            on:click={() => showCreateModal = true}
            class="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} class="mr-2" />
            Create Tournament
          </button>
        </div>
      {:else}
        <!-- Tournament Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {#each tournaments as tournament (tournament.id)}
            <TournamentCard
              {tournament}
              on:deleted={(e) => handleTournamentDeleted(e.detail.tournamentId)}
              on:updated={(e) => handleTournamentUpdated(e.detail.tournament)}
              on:view={handleViewTournament}
            />
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <!-- Create Tournament Modal -->
  {#if showCreateModal}
    <CreateTournamentModal
      on:created={(e) => handleTournamentCreated(e.detail.tournament)}
      on:close={() => showCreateModal = false}
    />
  {/if}
{/if}

<style>
  :global(body) {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
</style>
