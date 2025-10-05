<script>
  import { createEventDispatcher } from 'svelte';
  import { Trophy, Clock, Users, CheckCircle, XCircle, Minus } from 'lucide-svelte';
  import { apiService } from '../api.js';

  const dispatch = createEventDispatcher();

  let { match, participants, onClose, onResult } = $props();

  let loading = $state(false);
  let error = $state(null);
  let results = $state([]);
  let isSubmitting = $state(false);

  // Initialize results based on match participants
  $effect(() => {
    if (match && match.match_participants) {
      results = match.match_participants.map(mp => ({
        stage_participant_id: mp.stage_participant_id,
        participant_id: mp.participant_id,
        placement: mp.placement || 1,
        result: mp.result || '',
        points_earned: mp.points_earned || 0,
        score: mp.score || ''
      }));
    }
  });

  function getParticipantInfo(participantId) {
    return participants.find(p => p.participant_id === participantId)?.participant || null;
  }

  function updateResult(index, field, value) {
    results[index] = { ...results[index], [field]: value };
    
    // Auto-set placement based on result
    if (field === 'result') {
      if (value === 'WIN') {
        results[index].placement = 1;
        results[index].points_earned = 3;
      } else if (value === 'LOSS') {
        results[index].placement = 2;
        results[index].points_earned = 0;
      } else if (value === 'DRAW') {
        results[index].placement = 1;
        results[index].points_earned = 1;
      }
    }
  }

  async function submitResults() {
    if (!match) return;

    try {
      isSubmitting = true;
      error = null;

      console.log('Submitting match results:', { matchId: match.id, results });

      // Submit results to API
      await apiService.submitMatchResult(match.id, results);
      
      // Notify parent component
      dispatch('result', { matchId: match.id, results });
      
      // Close modal
      onClose();
      
    } catch (err) {
      console.error('Failed to submit match results:', err);
      error = err.message;
    } finally {
      isSubmitting = false;
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      onClose();
    }
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  // Check if all results are filled
  const canSubmit = $derived(() => {
    return results.every(r => r.result && r.result !== '');
  });

  // Get match status styling
  function getStatusClass(status) {
    switch (status) {
      case 'COMPLETED':
        return 'text-green-600 bg-green-50';
      case 'IN_PROGRESS':
        return 'text-blue-600 bg-blue-50';
      case 'PENDING':
        return 'text-gray-600 bg-gray-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  }
</script>

<!-- Modal Backdrop -->
<div 
  class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
  on:click={handleBackdropClick}
  on:keydown={handleKeydown}
  tabindex="-1"
  role="dialog"
  aria-modal="true"
>
  <!-- Modal Content -->
  <div 
    class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
    on:click|stopPropagation
  >
    <!-- Header -->
    <div class="flex items-center justify-between p-6 border-b border-gray-200">
      <div>
        <h2 class="text-xl font-semibold text-gray-900 flex items-center">
          <Trophy size={20} class="mr-2" />
          Match Details
        </h2>
        <p class="text-sm text-gray-500 mt-1">
          Match {match?.match_number} • Round {match?.round_number}
        </p>
      </div>
      
      <button
        on:click={onClose}
        class="text-gray-400 hover:text-gray-600 transition-colors"
        aria-label="Close modal"
      >
        <XCircle size={24} />
      </button>
    </div>

    <!-- Content -->
    <div class="p-6">
      {#if error}
        <div class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div class="text-sm text-red-700">{error}</div>
        </div>
      {/if}

      <!-- Match Info -->
      <div class="mb-6">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center space-x-4">
            <div class="px-3 py-1 rounded-full text-sm font-medium {getStatusClass(match?.status)}">
              {match?.status || 'PENDING'}
            </div>
            {#if match?.match_type}
              <div class="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                {match.match_type}
              </div>
            {/if}
          </div>
          
          {#if match?.scheduled_time}
            <div class="flex items-center text-sm text-gray-500">
              <Clock size={16} class="mr-1" />
              {new Date(match.scheduled_time).toLocaleString()}
            </div>
          {/if}
        </div>
      </div>

      <!-- Participants and Results -->
      <div class="space-y-4">
        <h3 class="text-lg font-medium text-gray-900">Participants & Results</h3>
        
        {#each results as result, index}
          {@const participant = getParticipantInfo(result.participant_id)}
          <div class="participant-card p-4 border border-gray-200 rounded-lg">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center">
                <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                  <Users size={20} class="text-blue-600" />
                </div>
                <div>
                  <h4 class="font-medium text-gray-900">
                    {participant?.name || 'Unknown Player'}
                  </h4>
                  {#if participant?.email}
                    <p class="text-sm text-gray-500">{participant.email}</p>
                  {/if}
                </div>
              </div>
              
              <div class="text-sm text-gray-500">
                Participant #{index + 1}
              </div>
            </div>

            <!-- Result Selection -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <!-- Result -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  Result
                </label>
                <select
                  bind:value={result.result}
                  on:change={(e) => updateResult(index, 'result', e.target.value)}
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select result</option>
                  <option value="WIN">Win</option>
                  <option value="LOSS">Loss</option>
                  <option value="DRAW">Draw</option>
                </select>
              </div>

              <!-- Placement -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  Placement
                </label>
                <input
                  type="number"
                  bind:value={result.placement}
                  on:change={(e) => updateResult(index, 'placement', parseInt(e.target.value))}
                  min="1"
                  max="10"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <!-- Points -->
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  Points Earned
                </label>
                <input
                  type="number"
                  bind:value={result.points_earned}
                  on:change={(e) => updateResult(index, 'points_earned', parseInt(e.target.value))}
                  min="0"
                  max="100"
                  class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <!-- Score (optional) -->
            <div class="mt-3">
              <label class="block text-sm font-medium text-gray-700 mb-2">
                Score (optional)
              </label>
              <input
                type="text"
                bind:value={result.score}
                on:change={(e) => updateResult(index, 'score', e.target.value)}
                placeholder="e.g., 2-1, 100-95"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        {/each}
      </div>

      <!-- Quick Result Buttons -->
      <div class="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 class="text-sm font-medium text-gray-700 mb-3">Quick Results</h4>
        <div class="flex space-x-2">
          <button
            on:click={() => {
              if (results.length >= 2) {
                updateResult(0, 'result', 'WIN');
                updateResult(1, 'result', 'LOSS');
              }
            }}
            class="px-3 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 transition-colors"
          >
            <CheckCircle size={16} class="inline mr-1" />
            Player 1 Wins
          </button>
          
          <button
            on:click={() => {
              if (results.length >= 2) {
                updateResult(0, 'result', 'LOSS');
                updateResult(1, 'result', 'WIN');
              }
            }}
            class="px-3 py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors"
          >
            <XCircle size={16} class="inline mr-1" />
            Player 2 Wins
          </button>
          
          <button
            on:click={() => {
              results.forEach((_, index) => {
                updateResult(index, 'result', 'DRAW');
              });
            }}
            class="px-3 py-2 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium hover:bg-yellow-200 transition-colors"
          >
            <Minus size={16} class="inline mr-1" />
            Draw
          </button>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="flex items-center justify-end space-x-3 p-6 border-t border-gray-200">
      <button
        on:click={onClose}
        class="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
      >
        Cancel
      </button>
      
      <button
        on:click={submitResults}
        disabled={!canSubmit || isSubmitting}
        class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
      >
        {#if isSubmitting}
          <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
          Submitting...
        {:else}
          <CheckCircle size={16} class="mr-2" />
          Submit Results
        {/if}
      </button>
    </div>
  </div>
</div>

<style>
  .participant-card {
    @apply transition-all duration-200;
  }
  
  .participant-card:hover {
    @apply shadow-sm;
  }
</style>

