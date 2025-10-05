<script>
  import { createEventDispatcher, onMount } from 'svelte';
  import { apiService } from '../api.js';
  import { X, Calendar, Users, Trophy, Settings } from 'lucide-svelte';
  import { getAllFormats, getFormatsForParticipantCount, getDefaultSettings, validateFormatSettings } from '../config/tournamentFormats.js';

  const dispatch = createEventDispatcher();

  let { isOpen = true } = $props();

  let loading = $state(false);
  let error = $state(null);
  let formData = $state({
    name: '',
    game: '',
    tournament_type: 'SINGLE_STAGE',
    format_type: 'SINGLE_ELIM',
    start_date: '',
    end_date: '',
    max_participants: '',
    settings: {}
  });

  let selectedFormat = $state(null);
  let formatSettings = $state({});
  let availableFormats = $state([]);

  // Initialize available formats once
  onMount(() => {
    availableFormats = getAllFormats();
    console.log('Available formats initialized:', availableFormats.length);
  });

  // Handle format change manually
  function handleFormatChange() {
    if (formData.format_type) {
      selectedFormat = availableFormats.find(f => f.id === formData.format_type);
      if (selectedFormat) {
        formatSettings = getDefaultSettings(formData.format_type);
        console.log('Format changed to:', formData.format_type, 'Settings:', formatSettings);
      }
    }
  }

  // Handle participant count change manually
  function handleParticipantCountChange() {
    const participantCount = parseInt(formData.max_participants) || 0;
    console.log('Participant count changed:', participantCount);
    
    if (participantCount > 0) {
      availableFormats = getFormatsForParticipantCount(participantCount);
    } else {
      availableFormats = getAllFormats();
    }
    
    console.log('Available formats updated:', availableFormats.length);
  }

  const tournamentTypes = [
    { value: 'SINGLE_STAGE', label: 'Single Stage' },
    { value: 'MULTI_STAGE', label: 'Multi Stage' }
  ];

  const games = [
    'Magic: The Gathering',
    'Pokemon',
    'Yu-Gi-Oh!',
    'Flesh and Blood',
    'Digimon',
    'Rocket League',
    'Counter-Strike',
    'FIFA',
    'Other'
  ];

  function closeModal() {
    dispatch('close');
  }

  function handleSubmit() {
    console.log('Create Tournament button clicked');
    console.log('Form data:', formData);
    console.log('Format settings:', formatSettings);
    console.log('Selected format:', selectedFormat);
    
    if (!formData.name.trim()) {
      error = 'Tournament name is required';
      return;
    }

    if (!formData.game.trim()) {
      error = 'Game is required';
      return;
    }

    if (!formData.format_type) {
      error = 'Tournament format is required';
      return;
    }

    // Validate format settings
    console.log('Validating format settings...');
    // Temporarily skip validation to test if this is causing the freeze
    // const validation = validateFormatSettings(formData.format_type, formatSettings);
    // console.log('Validation result:', validation);
    
    // if (!validation.valid) {
    //   error = `Format settings error: ${validation.errors.join(', ')}`;
    //   return;
    // }

    console.log('Starting tournament creation...');
    createTournament();
  }

  async function createTournament() {
    try {
      loading = true;
      error = null;

      console.log('Creating tournament with data:', formData);
      console.log('Format settings:', formatSettings);

      // Prepare data
      const data = {
        name: formData.name.trim(),
        game: formData.game.trim(),
        tournament_type: formData.tournament_type,
        format_type: formData.format_type,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
        max_participants: formData.max_participants ? parseInt(formData.max_participants) : null,
        settings: {
          // Simplified settings for now
          ...formatSettings
        }
      };

      console.log('Tournament data to create:', data);
      const response = await apiService.createTournament(data);
      console.log('Tournament created:', response);
      
      dispatch('created', { tournament: response.data });
      
      // Reset form
      formData = {
        name: '',
        game: '',
        tournament_type: 'SINGLE_STAGE',
        format_type: 'SINGLE_ELIM',
        start_date: '',
        end_date: '',
        max_participants: '',
        settings: {}
      };
      formatSettings = {};
      
    } catch (err) {
      console.error('Failed to create tournament:', err);
      error = err.message;
    } finally {
      loading = false;
    }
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
    role="dialog"
    tabindex="-1"
    aria-modal="true"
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
        <h2 id="modal-title" class="text-xl font-semibold text-gray-900">Create Tournament</h2>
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

        <!-- Tournament Name -->
        <div>
          <label for="name" class="block text-sm font-medium text-gray-700 mb-1">
            Tournament Name *
          </label>
          <input
            id="name"
            type="text"
            bind:value={formData.name}
            placeholder="Enter tournament name"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          />
        </div>

        <!-- Game -->
        <div>
          <label for="game" class="block text-sm font-medium text-gray-700 mb-1">
            Game
          </label>
          <select
            id="game"
            bind:value={formData.game}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a game</option>
            {#each games as game}
              <option value={game}>{game}</option>
            {/each}
          </select>
        </div>

        <!-- Tournament Type -->
        <div>
          <label for="tournament_type" class="block text-sm font-medium text-gray-700 mb-1">
            Tournament Type
          </label>
          <select
            id="tournament_type"
            bind:value={formData.tournament_type}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {#each tournamentTypes as type}
              <option value={type.value}>{type.label}</option>
            {/each}
          </select>
        </div>

        <!-- Tournament Format -->
        <div>
          <label for="format_type" class="block text-sm font-medium text-gray-700 mb-1">
            Tournament Format
          </label>
          <select
            id="format_type"
            bind:value={formData.format_type}
            on:change={handleFormatChange}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a format</option>
            {#each availableFormats as format}
              <option value={format.id}>
                {format.icon} {format.name}
              </option>
            {/each}
          </select>
          {#if selectedFormat}
            <p class="text-xs text-gray-500 mt-1">{selectedFormat.description}</p>
          {/if}
        </div>

        <!-- Format Settings -->
        {#if selectedFormat && selectedFormat.settings}
          <div class="bg-gray-50 p-4 rounded-lg">
            <h4 class="text-sm font-medium text-gray-700 mb-3 flex items-center">
              <Settings size={16} class="mr-2" />
              Format Settings
            </h4>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              {#each Object.entries(selectedFormat.settings) as [key, config]}
                <div>
                  <label for={key} class="block text-sm font-medium text-gray-600 mb-1">
                    {config.label || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </label>
                  
                  {#if config.type === 'number'}
                    <input
                      id={key}
                      type="number"
                      bind:value={formatSettings[key]}
                      min={config.min}
                      max={config.max}
                      class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  {:else if config.type === 'boolean'}
                    <select
                      id={key}
                      bind:value={formatSettings[key]}
                      class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value={true}>Yes</option>
                      <option value={false}>No</option>
                    </select>
                  {:else if config.type === 'select'}
                    <select
                      id={key}
                      bind:value={formatSettings[key]}
                      class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {#each config.options as option}
                        <option value={option}>{option}</option>
                      {/each}
                    </select>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Start Date -->
        <div>
          <label for="start_date" class="block text-sm font-medium text-gray-700 mb-1">
            Start Date
          </label>
          <input
            id="start_date"
            type="datetime-local"
            bind:value={formData.start_date}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <!-- End Date -->
        <div>
          <label for="end_date" class="block text-sm font-medium text-gray-700 mb-1">
            End Date
          </label>
          <input
            id="end_date"
            type="datetime-local"
            bind:value={formData.end_date}
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <!-- Max Participants -->
        <div>
          <label for="max_participants" class="block text-sm font-medium text-gray-700 mb-1">
            Max Participants
          </label>
          <input
            id="max_participants"
            type="number"
            bind:value={formData.max_participants}
            on:change={handleParticipantCountChange}
            placeholder="Leave empty for unlimited"
            min="2"
            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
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
            {loading ? 'Creating...' : 'Create Tournament'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
