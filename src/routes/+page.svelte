<script lang="ts">
	import type { MarketPrediction } from '$lib/types/marketPrediction';
	import MarketCard from '$lib/MarketCard.svelte';
	import { invalidateAll } from '$app/navigation';
	import OnChainTokenCard from '$lib/OnChainTokenCard.svelte';
	import BalanceDisplay from '$lib/BalanceDisplay.svelte';
	import CreateMarketModal from '$lib/CreateMarketModal.svelte';
	import { Button } from 'flowbite-svelte';

	let { data } = $props();
	let markets = $state(data?.result.markets ?? ([] as MarketPrediction[]));
	let marketOutcomes = $state(data?.result.marketOutcomes ?? []);
	let onChainTokens = $state(data?.result.onChainTokens ?? []);
	let userBalance = $state(data?.result.userBalance ?? 10000);
	let availableCoins = $state(data?.result.availableCoins ?? []);

	let createMarketOpen = $state(false);
	let betError = $state('');
	let betSuccess = $state('');

	$effect(() => {
		markets = data?.result.markets ?? [];
		userBalance = data?.result.userBalance ?? 10000;
	});

	function getOutcomeForMarket(market: MarketPrediction) {
		const found = marketOutcomes.find((o) => o.coinId === market.coinId);
		return found ?? { closed: false, outcome: null };
	}

	async function handleVote(coinId: string, type: 'yes' | 'no', amount: number) {
		betError = '';

		const formData = new FormData();
		formData.append('coinId', coinId);
		formData.append('type', type);
		formData.append('amount', amount.toString());

		const res = await fetch('./?/vote', {
			method: 'POST',
			body: formData
		});

		const result = await res.json();

		if (result.data?.error) {
			betError = result.data.error;
			setTimeout(() => (betError = ''), 3000);
		} else {
			// Show success message
			const coinName = markets.find(m => m.coinId === coinId)?.name || coinId;
			betSuccess = `✓ Bet placed! ${amount} BTCD on ${type.toUpperCase()} for ${coinName}`;
			setTimeout(() => (betSuccess = ''), 4000);
			await invalidateAll();
		}
	}

	async function handleCreateMarket(marketData: {
		coinId: string;
		targetPrice: number;
		endDate: string;
	}) {
		const formData = new FormData();
		formData.append('coinId', marketData.coinId);
		formData.append('targetPrice', marketData.targetPrice.toString());
		formData.append('endDate', marketData.endDate);

		const res = await fetch('./?/createMarket', {
			method: 'POST',
			body: formData
		});

		if (res.ok) {
			await invalidateAll();
		}
	}
</script>

<div class="min-h-screen w-full bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
	<!-- Header -->
	<header class="sticky top-0 z-50 border-b border-gray-700 bg-gray-900/80 backdrop-blur-lg">
		<div class="container mx-auto flex items-center justify-between px-4 py-4">
			<div class="flex items-center gap-3">
				<div class="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500">
					<span class="text-xl font-bold text-white">B</span>
				</div>
				<div>
					<h1 class="text-xl font-bold text-white">BTC Direct</h1>
					<p class="text-xs text-gray-400">Prediction Markets</p>
				</div>
			</div>

			<div class="flex items-center gap-4">
				<Button
					color="primary"
					class="bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600"
					onclick={() => (createMarketOpen = true)}
				>
					+ Create Market
				</Button>
				<BalanceDisplay balance={userBalance} />
			</div>
		</div>
	</header>

	<!-- Error Toast -->
	{#if betError}
		<div class="fixed right-4 top-20 z-50 rounded-lg bg-red-500 px-4 py-3 text-white shadow-lg animate-pulse">
			<div class="flex items-center gap-2">
				<svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
					<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
				</svg>
				<span>{betError}</span>
			</div>
		</div>
	{/if}

	<!-- Success Toast -->
	{#if betSuccess}
		<div class="fixed right-4 top-20 z-50 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-3 text-white shadow-lg">
			<div class="flex items-center gap-2">
				<svg class="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
					<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
				</svg>
				<span class="font-medium">{betSuccess}</span>
			</div>
		</div>
	{/if}

	<!-- Main Content -->
	<div class="container mx-auto max-w-7xl px-4 py-8">
		<h2 class="mb-6 text-center text-3xl font-bold text-white">Prediction Markets</h2>
		<p class="mb-8 text-center text-gray-400">
			Bet with BTCD Play tokens on crypto price predictions
		</p>

		{#if markets.length}
			<div class="grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
				{#each markets as market}
					<MarketCard outcome={getOutcomeForMarket(market)} coin={market} onVote={handleVote} />
				{/each}
			</div>
		{:else}
			<p class="text-center text-gray-500">Loading prediction markets...</p>
		{/if}
	</div>

	<!-- On-Chain Tokens Section -->
	{#if onChainTokens.length > 0}
		<div class="container mx-auto mt-10 max-w-7xl px-4 pb-20">
			<h2 class="mb-4 text-center text-2xl font-bold text-white">On-Chain Tokens</h2>
			<div class="flex gap-10 justify-center flex-wrap">
				{#each onChainTokens.filter((t): t is NonNullable<typeof t> => t !== null) as token}
					<OnChainTokenCard {token} />
				{/each}
			</div>
		</div>
	{/if}

	<div class="my-20"></div>
</div>

<!-- Create Market Modal -->
<CreateMarketModal
	bind:open={createMarketOpen}
	coins={availableCoins}
	onCreateMarket={handleCreateMarket}
/>

