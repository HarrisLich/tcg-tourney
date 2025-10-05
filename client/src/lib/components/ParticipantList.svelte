<script>
  import { onMount } from 'svelte';
  import { apiService } from '../api.js';
  import { Plus, User, Mail, Star, Trash2 } from 'lucide-svelte';
  import AddParticipantModal from './AddParticipantModal.svelte';

  let { tournamentId } = $props();

  let participants = $state([]);
  let loading = $state(true);
  let error = $state(null);
  let showAddModal = $state(false);
  let searchQuery = $state('');

  onMount(async () => {
    await loadParticipants();
  });

  async function loadParticipants() {
    try {
      loading = true;
      error = null;
      
      console.log('Loading participants for tournament:', tournamentId);
      const response = await apiService.getTournamentParticipants(tournamentId);
      console.log('Participants response:', response);
      participants = response.data || [];
      console.log('Participants loaded:', participants);
    } catch (err) {
      error = err.message;
      console.error('Failed to load participants:', err);
    } finally {
      loading = false;
      console.log('Participants loading completed, loading state:', loading);
    }
  }

  async function removeParticipant(participantId) {
    if (confirm('Are you sure you want to remove this participant?')) {
      try {
        await apiService.unregisterParticipant(tournamentId, participantId);
        await loadParticipants();
      } catch (err) {
        alert('Failed to remove participant: ' + err.message);
      }
    }
  }

  function handleAddParticipant() {
    console.log('Add Participant button clicked');
    console.log('Current showAddModal state:', showAddModal);
    showAddModal = true;
    console.log('showAddModal set to:', showAddModal);
  }

  function handleParticipantAdded() {
    showAddModal = false;
    loadParticipants();
  }

  const filteredParticipants = $derived(
    participants.filter(p => 
      p.participant?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.participant?.email && p.participant.email.toLowerCase().includes(searchQuery.toLowerCase()))
    )
  );

  // Debug effect to track showAddModal changes
  $effect(() => {
    console.log('showAddModal state changed to:', showAddModal);
  });
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <div>
      <h2 class="text-2xl font-bold text-gray-900">Participants</h2>
      <p class="text-gray-600">Manage tournament participants</p>
    </div>
    
    <button
      on:click={handleAddParticipant}
      class="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
    >
      <Plus size={16} class="mr-2" />
      Add Participant
    </button>
  </div>

  <!-- Search -->
  <div class="bg-white rounded-lg shadow-sm p-4">
    <div class="relative">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Search participants..."
        class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      <User size={20} class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
    </div>
  </div>

  <!-- Error Message -->
  {#if error}
    <div class="bg-red-50 border border-red-200 rounded-lg p-4">
      <div class="text-sm text-red-700">{error}</div>
    </div>
  {/if}

  <!-- Loading State -->
  {#if loading}
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each Array(6) as _}
        <div class="bg-white rounded-lg shadow-sm p-4 animate-pulse">
          <div class="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div class="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      {/each}
    </div>
  {:else if filteredParticipants.length === 0}
    <!-- Empty State -->
    <div class="text-center py-12 bg-white rounded-lg shadow-sm">
      <div class="mx-auto h-16 w-16 text-gray-400 mb-4">
        <User size={64} />
      </div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">No participants found</h3>
      <p class="text-gray-500 mb-6">
        {#if searchQuery}
          No participants match your search criteria.
        {:else}
          Start by adding participants to your tournament.
        {/if}
      </p>
      <button
        on:click={() => showAddModal = true}
        class="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
      >
        <Plus size={16} class="mr-2" />
        Add Participant
      </button>
    </div>
  {:else}
    <!-- Participants Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each filteredParticipants as registration (registration.id)}
        <div class="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow">
          <div class="flex items-start justify-between mb-3">
            <div class="flex items-center">
              <div class="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                <User size={20} class="text-blue-600" />
              </div>
              <div class="ml-3">
                <h3 class="text-sm font-semibold text-gray-900">{registration.participant.name}</h3>
                <p class="text-xs text-gray-500">{registration.participant.type}</p>
              </div>
            </div>
            
            <button
              on:click={() => removeParticipant(registration.participant_id)}
              class="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Remove participant"
            >
              <Trash2 size={16} />
            </button>
          </div>
          
          {#if registration.participant.email}
            <div class="flex items-center text-sm text-gray-600 mb-2">
              <Mail size={14} class="mr-2" />
              {registration.participant.email}
            </div>
          {/if}
          
          {#if registration.participant.skill_rating}
            <div class="flex items-center text-sm text-gray-600">
              <Star size={14} class="mr-2" />
              Rating: {registration.participant.skill_rating}
            </div>
          {/if}
          
          {#if registration.metadata && Object.keys(registration.metadata).length > 0}
            <div class="mt-3 pt-3 border-t border-gray-100">
              <div class="text-xs text-gray-500">
                {#each Object.entries(registration.metadata) as [key, value]}
                  <div class="flex justify-between">
                    <span class="capitalize">{key}:</span>
                    <span>{value}</span>
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<!-- Add Participant Modal -->
{#if showAddModal}
  <AddParticipantModal
    {tournamentId}
    on:added={handleParticipantAdded}
    on:close={() => showAddModal = false}
  />
{/if}
