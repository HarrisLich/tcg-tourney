<script>
  import { onMount } from 'svelte';
  import { apiService } from '../api.js';
  import { Trophy, Users, Clock, Target } from 'lucide-svelte';
  import { getFormatConfig, calculateMatchCount } from '../config/tournamentFormats.js';

  let { tournamentId, stageId, formatType = 'SINGLE_ELIM' } = $props();

  let matches = $state([]);
  let participants = $state([]);
  let loading = $state(true);
  let error = $state(null);
  let selectedMatch = $state(null);

  const formatConfig = getFormatConfig(formatType);

  onMount(async () => {
    await loadBracketData();
  });

  async function loadBracketData() {
    try {
      loading = true;
      error = null;

      console.log('Loading bracket data for stage:', stageId);
      
      // Load matches for this stage
      const matchesResponse = await apiService.getStageMatches(stageId);
      matches = matchesResponse.data || [];
      
      // Load participants for this stage
      const participantsResponse = await apiService.getStageParticipants(stageId);
      participants = participantsResponse.data || [];

      console.log('Bracket data loaded:', { matches: matches.length, participants: participants.length });
    } catch (err) {
      console.error('Failed to load bracket data:', err);
      error = err.message;
    } finally {
      loading = false;
    }
  }

  function handleMatchClick(match) {
    selectedMatch = match;
    console.log('Match selected:', match);
  }

  function handleMatchResult(matchId, results) {
    console.log('Submitting match results:', { matchId, results });
    // TODO: Implement match result submission
  }

  // Group matches by round
  const matchesByRound = $derived(() => {
    const grouped = {};
    matches.forEach(match => {
      const round = match.round_number || 1;
      if (!grouped[round]) {
        grouped[round] = [];
      }
      grouped[round].push(match);
    });
    
    // Sort rounds and matches within rounds
    const sortedRounds = Object.keys(grouped).sort((a, b) => parseInt(a) - parseInt(b));
    const result = {};
    sortedRounds.forEach(round => {
      result[round] = grouped[round].sort((a, b) => (a.match_number || 0) - (b.match_number || 0));
    });
    
    return result;
  });

  // Get participant info by ID
  function getParticipantInfo(participantId) {
    return participants.find(p => p.participant_id === participantId)?.participant || null;
  }

  // Get match status styling
  function getMatchStatusClass(match) {
    switch (match.status) {
      case 'COMPLETED':
        return 'bg-green-50 border-green-200';
      case 'IN_PROGRESS':
        return 'bg-blue-50 border-blue-200';
      case 'PENDING':
        return 'bg-gray-50 border-gray-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  }
</script>

<div class="bracket-container">
  {#if loading}
    <div class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      <span class="ml-3 text-gray-600">Loading bracket...</span>
    </div>
  {:else if error}
    <div class="bg-red-50 border border-red-200 rounded-lg p-4">
      <div class="text-sm text-red-700">{error}</div>
    </div>
  {:else}
    <!-- Bracket Header -->
    <div class="mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold text-gray-900 flex items-center">
            {#if formatConfig}
              <span class="mr-2">{formatConfig.icon}</span>
            {/if}
            {formatConfig?.name || formatType} Bracket
          </h2>
          <p class="text-gray-600 mt-1">
            {matches.length} matches • {participants.length} participants
          </p>
        </div>
        
        <div class="flex items-center space-x-4 text-sm text-gray-500">
          <div class="flex items-center">
            <Clock size={16} class="mr-1" />
            {matches.filter(m => m.status === 'COMPLETED').length} completed
          </div>
          <div class="flex items-center">
            <Target size={16} class="mr-1" />
            {matches.filter(m => m.status === 'PENDING').length} pending
          </div>
        </div>
      </div>
    </div>

    <!-- Format-specific bracket rendering -->
    {#if formatType === 'SINGLE_ELIM'}
      <SingleEliminationBracket {matchesByRound} {participants} {onMatchClick} />
    {:else if formatType === 'DOUBLE_ELIM'}
      <DoubleEliminationBracket {matchesByRound} {participants} {onMatchClick} />
    {:else if formatType === 'SWISS'}
      <SwissPairings {matchesByRound} {participants} {onMatchClick} />
    {:else if formatType === 'ROUND_ROBIN'}
      <RoundRobinSchedule {matchesByRound} {participants} {onMatchClick} />
    {:else if formatType === 'GRAND_PRIX'}
      <GrandPrixSchedule {matchesByRound} {participants} {onMatchClick} />
    {:else}
      <!-- Default bracket view -->
      <DefaultBracketView {matchesByRound} {participants} {onMatchClick} />
    {/if}

    <!-- Match Detail Modal -->
    {#if selectedMatch}
      <MatchDetailModal 
        match={selectedMatch}
        participants={participants}
        onClose={() => selectedMatch = null}
        onResult={handleMatchResult}
      />
    {/if}
  {/if}
</div>

<!-- Single Elimination Bracket Component -->
{#snippet SingleEliminationBracket(matchesByRound, participants, onMatchClick)}
  <div class="single-elim-bracket">
    <div class="flex justify-center space-x-8 overflow-x-auto py-4">
      {#each Object.entries(matchesByRound) as [round, roundMatches]}
        <div class="round-column flex-shrink-0">
          <div class="text-center mb-4">
            <h3 class="text-lg font-semibold text-gray-900">
              {#if round === '1'}
                First Round
              {:else if round === '2'}
                Quarterfinals
              {:else if round === '3'}
                Semifinals
              {:else if round === '4'}
                Finals
              {:else}
                Round {round}
              {/if}
            </h3>
            <p class="text-sm text-gray-500">{roundMatches.length} matches</p>
          </div>
          
          <div class="space-y-4">
            {#each roundMatches as match}
              <div 
                class="match-card p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow {getMatchStatusClass(match)}"
                on:click={() => onMatchClick(match)}
              >
                <div class="text-xs text-gray-500 mb-2">Match {match.match_number}</div>
                
                {#each match.match_participants || [] as matchParticipant}
                  {@const participant = getParticipantInfo(matchParticipant.participant_id)}
                  <div class="participant-row flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0">
                    <div class="flex items-center">
                      <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                        <Users size={14} class="text-blue-600" />
                      </div>
                      <span class="font-medium">
                        {participant?.name || 'Unknown Player'}
                      </span>
                    </div>
                    
                    {#if matchParticipant.result}
                      <div class="text-sm font-semibold {matchParticipant.result === 'WIN' ? 'text-green-600' : 'text-red-600'}">
                        {matchParticipant.result}
                      </div>
                    {/if}
                  </div>
                {/each}
                
                {#if match.status === 'COMPLETED'}
                  <div class="mt-2 text-xs text-green-600 font-medium">
                    <Trophy size={12} class="inline mr-1" />
                    Completed
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
{/snippet}

<!-- Swiss Pairings Component -->
{#snippet SwissPairings(matchesByRound, participants, onMatchClick)}
  <div class="swiss-pairings">
    {#each Object.entries(matchesByRound) as [round, roundMatches]}
      <div class="round-section mb-8">
        <div class="text-center mb-4">
          <h3 class="text-xl font-semibold text-gray-900">Round {round}</h3>
          <p class="text-sm text-gray-500">{roundMatches.length} pairings</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each roundMatches as match}
            <div 
              class="pairing-card p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow {getMatchStatusClass(match)}"
              on:click={() => onMatchClick(match)}
            >
              <div class="text-xs text-gray-500 mb-2">Pairing {match.match_number}</div>
              
              <div class="space-y-2">
                {#each match.match_participants || [] as matchParticipant}
                  {@const participant = getParticipantInfo(matchParticipant.participant_id)}
                  <div class="participant-row flex items-center justify-between">
                    <div class="flex items-center">
                      <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                        <Users size={12} class="text-blue-600" />
                      </div>
                      <span class="text-sm font-medium">
                        {participant?.name || 'Unknown Player'}
                      </span>
                    </div>
                    
                    {#if matchParticipant.result}
                      <div class="text-xs font-semibold {matchParticipant.result === 'WIN' ? 'text-green-600' : matchParticipant.result === 'DRAW' ? 'text-yellow-600' : 'text-red-600'}">
                        {matchParticipant.result}
                      </div>
                    {/if}
                  </div>
                {/each}
              </div>
              
              {#if match.status === 'COMPLETED'}
                <div class="mt-2 text-xs text-green-600 font-medium">
                  <Trophy size={12} class="inline mr-1" />
                  Completed
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<!-- Round Robin Schedule Component -->
{#snippet RoundRobinSchedule(matchesByRound, participants, onMatchClick)}
  <div class="round-robin-schedule">
    <div class="text-center mb-6">
      <h3 class="text-xl font-semibold text-gray-900">Round Robin Schedule</h3>
      <p class="text-sm text-gray-500">Every participant plays every other participant once</p>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each Object.values(matchesByRound).flat() as match}
        <div 
          class="match-card p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow {getMatchStatusClass(match)}"
          on:click={() => onMatchClick(match)}
        >
          <div class="text-xs text-gray-500 mb-2">Match {match.match_number}</div>
          
          <div class="space-y-2">
            {#each match.match_participants || [] as matchParticipant}
              {@const participant = getParticipantInfo(matchParticipant.participant_id)}
              <div class="participant-row flex items-center justify-between">
                <div class="flex items-center">
                  <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                    <Users size={12} class="text-blue-600" />
                  </div>
                  <span class="text-sm font-medium">
                    {participant?.name || 'Unknown Player'}
                  </span>
                </div>
                
                {#if matchParticipant.result}
                  <div class="text-xs font-semibold {matchParticipant.result === 'WIN' ? 'text-green-600' : matchParticipant.result === 'DRAW' ? 'text-yellow-600' : 'text-red-600'}">
                    {matchParticipant.result}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
          
          {#if match.status === 'COMPLETED'}
            <div class="mt-2 text-xs text-green-600 font-medium">
              <Trophy size={12} class="inline mr-1" />
              Completed
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
{/snippet}

<!-- Grand Prix Schedule Component -->
{#snippet GrandPrixSchedule(matchesByRound, participants, onMatchClick)}
  <div class="grand-prix-schedule">
    {#each Object.entries(matchesByRound) as [round, roundMatches]}
      <div class="race-section mb-8">
        <div class="text-center mb-4">
          <h3 class="text-xl font-semibold text-gray-900">Race {round}</h3>
          <p class="text-sm text-gray-500">{roundMatches.length} races</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {#each roundMatches as match}
            <div 
              class="race-card p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow {getMatchStatusClass(match)}"
              on:click={() => onMatchClick(match)}
            >
              <div class="text-xs text-gray-500 mb-2">Race {match.match_number}</div>
              
              <div class="space-y-2">
                {#each match.match_participants || [] as matchParticipant}
                  {@const participant = getParticipantInfo(matchParticipant.participant_id)}
                  <div class="participant-row flex items-center justify-between">
                    <div class="flex items-center">
                      <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                        <Users size={12} class="text-blue-600" />
                      </div>
                      <span class="text-sm font-medium">
                        {participant?.name || 'Unknown Player'}
                      </span>
                    </div>
                    
                    {#if matchParticipant.result}
                      <div class="text-xs font-semibold {matchParticipant.result === 'WIN' ? 'text-green-600' : 'text-red-600'}">
                        {matchParticipant.result}
                      </div>
                    {/if}
                  </div>
                {/each}
              </div>
              
              {#if match.status === 'COMPLETED'}
                <div class="mt-2 text-xs text-green-600 font-medium">
                  <Trophy size={12} class="inline mr-1" />
                  Completed
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<!-- Default Bracket View -->
{#snippet DefaultBracketView(matchesByRound, participants, onMatchClick)}
  <div class="default-bracket">
    <div class="text-center mb-6">
      <h3 class="text-xl font-semibold text-gray-900">Tournament Matches</h3>
      <p class="text-sm text-gray-500">Click on any match to view details</p>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each Object.values(matchesByRound).flat() as match}
        <div 
          class="match-card p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow {getMatchStatusClass(match)}"
          on:click={() => onMatchClick(match)}
        >
          <div class="text-xs text-gray-500 mb-2">Match {match.match_number}</div>
          
          <div class="space-y-2">
            {#each match.match_participants || [] as matchParticipant}
              {@const participant = getParticipantInfo(matchParticipant.participant_id)}
              <div class="participant-row flex items-center justify-between">
                <div class="flex items-center">
                  <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                    <Users size={12} class="text-blue-600" />
                  </div>
                  <span class="text-sm font-medium">
                    {participant?.name || 'Unknown Player'}
                  </span>
                </div>
                
                {#if matchParticipant.result}
                  <div class="text-xs font-semibold {matchParticipant.result === 'WIN' ? 'text-green-600' : matchParticipant.result === 'DRAW' ? 'text-yellow-600' : 'text-red-600'}">
                    {matchParticipant.result}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
          
          {#if match.status === 'COMPLETED'}
            <div class="mt-2 text-xs text-green-600 font-medium">
              <Trophy size={12} class="inline mr-1" />
              Completed
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
{/snippet}

<style>
  .bracket-container {
    @apply w-full;
  }
  
  .round-column {
    @apply min-w-64;
  }
  
  .match-card {
    @apply transition-all duration-200;
  }
  
  .match-card:hover {
    @apply transform scale-105;
  }
  
  .participant-row {
    @apply transition-colors duration-200;
  }
</style>

