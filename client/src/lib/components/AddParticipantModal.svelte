<script>
  import { createEventDispatcher } from 'svelte';
  import { apiService } from '../api.js';
  import { X, User, Mail, Star } from 'lucide-svelte';

  const dispatch = createEventDispatcher();

  let { tournamentId, isOpen = true } = $props();

  let loading = $state(false);
  let error = $state(null);
  let formData = $state({
    name: '',
    email: '',
    skill_rating: '',
    type: 'INDIVIDUAL',
    metadata: {}
  });

  const participantTypes = [
    { value: 'INDIVIDUAL', label: 'Individual' },
    { value: 'TEAM', label: 'Team' }
  ];

  async function handleSubmit() {
    if (!formData.name.trim()) {
      error = 'Participant name is required';
      return;
    }

    try {
      loading = true;
      error = null;

      console.log('Creating participant with data:', formData);
      console.log('For tournament ID:', tournamentId);

      // First create the participant
      const participantData = {
        name: formData.name.trim(),
        email: formData.email || null,
        skill_rating: formData.skill_rating ? parseInt(formData.skill_rating) : null,
        type: formData.type,
        metadata: formData.metadata
      };

      console.log('Participant data to create:', participantData);
      const participantResponse = await apiService.createParticipant(participantData);
      console.log('Participant created:', participantResponse);
      
      // Then register them to the tournament
      console.log('Registering participant to tournament...');
      await apiService.registerParticipant(tournamentId, participantResponse.data.id);
      console.log('Participant registered successfully');
      
      dispatch('added');
      
      // Reset form
      formData = {
        name: '',
        email: '',
        skill_rating: '',
        type: 'INDIVIDUAL',
        metadata: {}
      };
    } catch (err) {
      console.error('Failed to add participant:', err);
      error = err.message;
    } finally {
      loading = false;
    }
  }

  function closeModal() {
    dispatch('close');
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      closeModal();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if isOpen}
  <!-- Backdrop -->
  <div
    class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
    on:click={closeModal}
    on:keydown={handleKeydown}
    role="button"
    tabindex="0"
  >
    <!-- Modal -->
    <div
      class="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
      on:click|stopPropagation
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <!-- Header -->
      <div class="flex items-center justify-between p-6 border-b border-gray-200">
        <h2 id="modal-title" class="text-xl font-semibold text-gray-900">Add Participant</h2>
        <button
          on:click={closeModal}
          class="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <!-- Form -->
      <form on:submit|preventDefault={handleSubmit} class="p-6 space-y-4">
        <!-- Error Message -->
        {#if error}
          <div class="bg-red-50 border border-red-200 rounded-lg p-3">
            <div class="text-sm text-red-700">{error}</div>
          </div>
        {/if}

        <!-- Participant Name -->
        <div>
          <label for="name" class="block text-sm font-medium text-gray-700 mb-1">
            Name *
          </label>
          <div class="relative">
            <User size={16} class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              id="name"
              type="text"
              bind:value={formData.name}
              placeholder="Enter participant name"
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <!-- Email -->
        <div>
          <label for="email" class="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <div class="relative">
            <Mail size={16} class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              id="email"
              type="email"
              bind:value={formData.email}
              placeholder="Enter email address"
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <!-- Type -->
        <div>
          <label for="type" class="block text-sm font-medium text-gray-700 mb-1">
            Type
          </label>
          <select
            id="type"
            bind:value={formData.type}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {#each participantTypes as type}
              <option value={type.value}>{type.label}</option>
            {/each}
          </select>
        </div>

        <!-- Skill Rating -->
        <div>
          <label for="skill_rating" class="block text-sm font-medium text-gray-700 mb-1">
            Skill Rating
          </label>
          <div class="relative">
            <Star size={16} class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              id="skill_rating"
              type="number"
              bind:value={formData.skill_rating}
              placeholder="Enter skill rating"
              min="1"
              max="1000"
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center justify-end gap-3 pt-4">
          <button
            type="button"
            on:click={closeModal}
            class="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? 'Adding...' : 'Add Participant'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
