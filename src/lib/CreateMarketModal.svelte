<script lang="ts">
	import { Button, Modal, Input, Label, Select } from 'flowbite-svelte';

	let { open = $bindable(false), coins = [], onCreateMarket } = $props<{
		open: boolean;
		coins: Array<{ id: string; name: string; symbol: string; image: string; current_price: number }>;
		onCreateMarket: (market: {
			coinId: string;
			targetPrice: number;
			endDate: string;
		}) => void;
	}>();

	let selectedCoinId = $state('');
	let targetPrice = $state(0);
	let endDate = $state('');

	const selectedCoin = $derived(coins.find((c: typeof coins[0]) => c.id === selectedCoinId));

	function handleSubmit() {
		if (!selectedCoinId || !targetPrice || !endDate) return;

		onCreateMarket({
			coinId: selectedCoinId,
			targetPrice,
			endDate
		});

		// Reset form
		selectedCoinId = '';
		targetPrice = 0;
		endDate = '';
		open = false;
	}

	function setDefaultPrice() {
		if (selectedCoin) {
			targetPrice = Math.round(selectedCoin.current_price * 1.1); // Default to 10% above current
		}
	}

	$effect(() => {
		if (selectedCoinId) {
			setDefaultPrice();
		}
	});

	// Set minimum date to tomorrow
	const minDate = $derived(() => {
		const tomorrow = new Date();
		tomorrow.setDate(tomorrow.getDate() + 1);
		return tomorrow.toISOString().split('T')[0];
	});
</script>

<Modal bind:open size="md" title="Create Prediction Market" class="bg-gray-900">
	<form onsubmit={(e: Event) => { e.preventDefault(); handleSubmit(); }} class="space-y-6">
		<div>
			<Label for="coin" class="mb-2 block">Select Cryptocurrency</Label>
			<Select id="coin" bind:value={selectedCoinId} class="w-full">
				<option value="">Choose a coin...</option>
				{#each coins as coin}
					<option value={coin.id}>
						{coin.name} ({coin.symbol.toUpperCase()}) - ${coin.current_price.toLocaleString()}
					</option>
				{/each}
			</Select>
		</div>

		{#if selectedCoin}
			<div class="rounded-lg bg-gray-100 p-4 dark:bg-gray-800">
				<div class="flex items-center gap-3">
					<img src={selectedCoin.image} alt={selectedCoin.name} class="h-10 w-10 rounded-full" />
					<div>
						<p class="font-semibold">{selectedCoin.name}</p>
						<p class="text-sm text-gray-500">
							Current: ${selectedCoin.current_price.toLocaleString()}
						</p>
					</div>
				</div>
			</div>
		{/if}

		<div>
			<Label for="targetPrice" class="mb-2 block">Target Price (USD)</Label>
			<Input
				id="targetPrice"
				type="number"
				bind:value={targetPrice}
				step="0.01"
				min="0"
				placeholder="Enter target price"
			/>
			<p class="mt-1 text-xs text-gray-500">
				Will the price reach ${targetPrice.toLocaleString()} by the end date?
			</p>
		</div>

		<div>
			<Label for="endDate" class="mb-2 block">End Date</Label>
			<Input id="endDate" type="date" bind:value={endDate} min={minDate()} />
		</div>

		<div class="flex justify-end gap-3">
			<Button color="alternative" onclick={() => (open = false)}>Cancel</Button>
			<Button
				type="submit"
				color="primary"
				disabled={!selectedCoinId || !targetPrice || !endDate}
				class="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
			>
				Create Market
			</Button>
		</div>
	</form>
</Modal>
