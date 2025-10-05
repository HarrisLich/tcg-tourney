<script>
  import { onMount } from 'svelte';
  import { apiService } from '../api.js';
  import { Trophy, Medal, Award, Users, TrendingUp, Target } from 'lucide-svelte';
  import { getFormatConfig } from '../config/tournamentFormats.js';

  let { tournamentId, stageId, formatType = 'SINGLE_ELIM' } = $props();

  let standings = $state([]);
  let loading = $state(true);
  let error = $state(null);
  let sortBy = $state('rank');
  let sortOrder = $state('asc');

  const formatConfig = getFormatConfig(formatType);

  onMount(async () => {
    await loadStandings();
  });

  async function loadStandings() {
    try {
      loading = true;
      error = null;

      console.log('Loading standings for stage:', stageId);
      
      const response = await apiService.getStageStandings(stageId);
      standings = response.data || [];

      console.log('Standings loaded:', standings.length);
    } catch (err) {
      console.error('Failed to load standings:', err);
      error = err.message;
    } finally {
      loading = false;
    }
  }

  function handleSort(field) {
    if (sortBy === field) {
      sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      sortBy = field;
      sortOrder = 'asc';
    }
  }

  // Sort standings based on current sort settings
  const sortedStandings = $derived(() => {
    return [...standings].sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      // Handle numeric values
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
      }

      // Handle string values
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return 0;
    });
  });

  function getRankIcon(rank) {
    switch (rank) {
      case 1:
        return Trophy;
      case 2:
        return Medal;
      case 3:
        return Award;
      default:
        return Target;
    }
  }

  function getRankColor(rank) {
    switch (rank) {
      case 1:
        return 'text-yellow-600 bg-yellow-50';
      case 2:
        return 'text-gray-600 bg-gray-50';
      case 3:
        return 'text-orange-600 bg-orange-50';
      default:
        return 'text-gray-500 bg-gray-50';
    }
  }

  function getParticipantName(standing) {
    return standing.participant?.name || 'Unknown Player';
  }

  function getParticipantEmail(standing) {
    return standing.participant?.email || '';
  }

  function getSortIcon(field) {
    if (sortBy !== field) return null;
    return sortOrder === 'asc' ? '↑' : '↓';
  }
</script>

<div class="standings-container">
  {#if loading}
    <div class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <span class="ml-3 text-gray-600">Loading standings...</span>
    </div>
  {:else if error}
    <div class="bg-red-50 border border-red-200 rounded-lg p-4">
      <div class="text-sm text-red-700">{error}</div>
    </div>
  {:else}
    <!-- Standings Header -->
    <div class="mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold text-gray-900 flex items-center">
            {#if formatConfig}
              <span class="mr-2">{formatConfig.icon}</span>
            {/if}
            Tournament Standings
          </h2>
          <p class="text-gray-600 mt-1">
            {standings.length} participants
          </p>
        </div>
        
        <div class="flex items-center space-x-4 text-sm text-gray-500">
          <div class="flex items-center">
            <Users size={16} class="mr-1" />
            {standings.length} total
          </div>
          <div class="flex items-center">
            <TrendingUp size={16} class="mr-1" />
            {standings.filter(s => s.wins > 0).length} with wins
          </div>
        </div>
      </div>
    </div>

    <!-- Standings Table -->
    <div class="bg-white rounded-lg shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <!-- Rank -->
              <th 
                class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                on:click={() => handleSort('rank')}
              >
                <div class="flex items-center">
                  Rank {getSortIcon('rank')}
                </div>
              </th>

              <!-- Participant -->
              <th 
                class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                on:click={() => handleSort('participant_name')}
              >
                <div class="flex items-center">
                  Participant {getSortIcon('participant_name')}
                </div>
              </th>

              <!-- Record (W-L-D) -->
              <th 
                class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                on:click={() => handleSort('wins')}
              >
                <div class="flex items-center">
                  Record {getSortIcon('wins')}
                </div>
              </th>

              <!-- Points -->
              <th 
                class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                on:click={() => handleSort('total_points')}
              >
                <div class="flex items-center">
                  Points {getSortIcon('total_points')}
                </div>
              </th>

              <!-- Additional columns based on format -->
              {#if formatType === 'SWISS'}
                <th 
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  on:click={() => handleSort('opponent_match_win_percentage')}
                >
                  <div class="flex items-center">
                    OMW% {getSortIcon('opponent_match_win_percentage')}
                  </div>
                </th>
              {/if}

              {#if formatType === 'ROUND_ROBIN'}
                <th 
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  on:click={() => handleSort('game_win_percentage')}
                >
                  <div class="flex items-center">
                    GWP% {getSortIcon('game_win_percentage')}
                  </div>
                </th>
              {/if}

              {#if formatType === 'GRAND_PRIX'}
                <th 
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  on:click={() => handleSort('races_completed')}
                >
                  <div class="flex items-center">
                    Races {getSortIcon('races_completed')}
                  </div>
                </th>
              {/if}

              <!-- Status -->
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          
          <tbody class="bg-white divide-y divide-gray-200">
            {#each sortedStandings as standing}
              {@const RankIcon = getRankIcon(standing.rank)}
              <tr class="hover:bg-gray-50 transition-colors">
                <!-- Rank -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center">
                    <div class="flex-shrink-0 w-8 h-8 rounded-full {getRankColor(standing.rank)} flex items-center justify-center">
                      <RankIcon size={16} />
                    </div>
                    <div class="ml-3">
                      <div class="text-sm font-medium text-gray-900">
                        #{standing.rank}
                      </div>
                    </div>
                  </div>
                </td>

                <!-- Participant -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center">
                    <div class="flex-shrink-0 w-10 h-10">
                      <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users size={20} class="text-blue-600" />
                      </div>
                    </div>
                    <div class="ml-4">
                      <div class="text-sm font-medium text-gray-900">
                        {getParticipantName(standing)}
                      </div>
                      {#if getParticipantEmail(standing)}
                        <div class="text-sm text-gray-500">
                          {getParticipantEmail(standing)}
                        </div>
                      {/if}
                    </div>
                  </div>
                </td>

                <!-- Record -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="text-sm text-gray-900">
                    <span class="font-medium text-green-600">{standing.wins || 0}</span>
                    -
                    <span class="font-medium text-red-600">{standing.losses || 0}</span>
                    {#if standing.draws > 0}
                      -
                      <span class="font-medium text-yellow-600">{standing.draws || 0}</span>
                    {/if}
                  </div>
                  <div class="text-xs text-gray-500">
                    {((standing.wins || 0) + (standing.losses || 0) + (standing.draws || 0))} games
                  </div>
                </td>

                <!-- Points -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="text-sm font-medium text-gray-900">
                    {standing.total_points || 0}
                  </div>
                  {#if standing.points_per_game}
                    <div class="text-xs text-gray-500">
                      {standing.points_per_game.toFixed(2)} PPG
                    </div>
                  {/if}
                </td>

                <!-- Format-specific columns -->
                {#if formatType === 'SWISS'}
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {standing.opponent_match_win_percentage ? (standing.opponent_match_win_percentage * 100).toFixed(1) + '%' : '-'}
                  </td>
                {/if}

                {#if formatType === 'ROUND_ROBIN'}
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {standing.game_win_percentage ? (standing.game_win_percentage * 100).toFixed(1) + '%' : '-'}
                  </td>
                {/if}

                {#if formatType === 'GRAND_PRIX'}
                  <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {standing.races_completed || 0} / {standing.total_races || 0}
                  </td>
                {/if}

                <!-- Status -->
                <td class="px-6 py-4 whitespace-nowrap">
                  <span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full {
                    standing.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                    standing.status === 'ELIMINATED' ? 'bg-red-100 text-red-800' :
                    standing.status === 'ADVANCED' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }">
                    {standing.status || 'ACTIVE'}
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Summary Stats -->
    <div class="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-white p-4 rounded-lg shadow-sm">
        <div class="flex items-center">
          <Trophy size={20} class="text-yellow-600 mr-2" />
          <div>
            <div class="text-sm font-medium text-gray-900">Leader</div>
            <div class="text-lg font-semibold text-gray-900">
              {sortedStandings[0] ? getParticipantName(sortedStandings[0]) : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow-sm">
        <div class="flex items-center">
          <Target size={20} class="text-blue-600 mr-2" />
          <div>
            <div class="text-sm font-medium text-gray-900">Total Games</div>
            <div class="text-lg font-semibold text-gray-900">
              {standings.reduce((sum, s) => sum + (s.wins || 0) + (s.losses || 0) + (s.draws || 0), 0)}
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white p-4 rounded-lg shadow-sm">
        <div class="flex items-center">
          <TrendingUp size={20} class="text-green-600 mr-2" />
          <div>
            <div class="text-sm font-medium text-gray-900">Active Players</div>
            <div class="text-lg font-semibold text-gray-900">
              {standings.filter(s => s.status === 'ACTIVE').length}
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .standings-container {
    @apply w-full;
  }
  
  th {
    @apply transition-colors duration-200;
  }
  
  th:hover {
    @apply bg-gray-100;
  }
  
  tr {
    @apply transition-colors duration-200;
  }
  
  tr:hover {
    @apply bg-gray-50;
  }
</style>

