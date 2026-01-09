<script lang="ts">
	import type { MarketPrediction } from '$lib/types/marketPrediction';
	import { Button, Progressbar, Card, Avatar, Input } from 'flowbite-svelte';
	import { sineOut } from 'svelte/easing';

	let { coin, outcome, onVote } = $props<{
		coin: MarketPrediction;
		outcome?: { closed: boolean; outcome: 'yes' | 'no' | null };
		onVote: (coinId: string, type: 'yes' | 'no', amount: number) => void;
	}>();

	let betAmount = $state(100);

	const emitVote = (type: 'yes' | 'no') => {
		if (betAmount > 0) {
			onVote(coin.coinId, type, betAmount);
		}
	};

	let yesPercentage = $derived(
		Math.round((coin.odds.yes / (coin.odds.yes + coin.odds.no)) * 100) || 50
	);
	let noPercentage = $derived(100 - yesPercentage);

	let formattedEndDate = $derived(
		new Date(coin.prediction_end).toLocaleDateString('en-US', {
			month: 'long',
			day: 'numeric'
		})
	);

	let statusText = $derived(() => {
		if (outcome?.closed) {
			return `Market closed: Winner is ${outcome.outcome ? outcome.outcome.toUpperCase() : 'N/A'}`;
		}
		return `Will it reach $${coin.prediction_price.toLocaleString()} by ${formattedEndDate}?`;
	});

	let statusClass = $derived(() => {
		if (outcome?.closed) {
			return outcome.outcome === 'yes'
				? 'text-green-600'
				: outcome.outcome === 'no'
					? 'text-red-600'
					: '';
		}
		return '';
	});

	let potentialWinYes = $derived(() => {
		const odds = coin.odds.oddsYes > 0 ? coin.odds.oddsYes : 2;
		return Math.round(betAmount * (1 + odds));
	});

	let potentialWinNo = $derived(() => {
		const odds = coin.odds.oddsNo > 0 ? coin.odds.oddsNo : 2;
		return Math.round(betAmount * (1 + odds));
	});

	let winningAmount = $derived(() => {
		if (!outcome?.closed || !outcome?.outcome) return null;
		if (outcome.outcome === 'yes') {
			return coin.odds.yes * coin.odds.oddsYes;
		} else if (outcome.outcome === 'no') {
			return coin.odds.no * coin.odds.oddsNo;
		}
		return 0;
	});

	let oddsPrimeDivision = $derived(() => {
		const yes = coin.odds.yes;
		const no = coin.odds.no;
		if (yes === 0 && no === 0) return '0 : 0';
		if (yes === 0) return `0 : 1`;
		if (no === 0) return `1 : 0`;
		function gcd(a: number, b: number): number {
			return b === 0 ? a : gcd(b, a % b);
		}
		const divisor = gcd(yes, no);
		return `${yes / divisor} : ${no / divisor}`;
	});
</script>

{#if coin}
	<Card class="p-4 transition-all hover:shadow-lg sm:p-5 md:p-7">
		<div class="flex flex-col items-center pb-4">
			<Avatar size="md" src={coin.image} class="border border-solid border-zinc-300 p-px" />
			<h5 class="mb-1 text-xl font-medium text-gray-900 dark:text-white">{coin.name}</h5>
			<p class={`mt-2 mb-4 text-lg font-bold text-gray-700 dark:text-gray-200 ${statusClass}`}>
				{statusText()}
			</p>
			<div class="mt-2 mb-4 flex items-center justify-center gap-2">
				<p class="text-xs text-gray-400">${coin.current_price.toLocaleString()}</p>
				<p class="text-xs text-gray-400">|</p>
				<p class="text-xs text-gray-400">{coin.prediction_end}</p>
				<p class="text-xs text-gray-400">|</p>
				<p class="text-xs text-gray-400">
					Odds: {oddsPrimeDivision()}
				</p>
			</div>
			<div class="w-full">
				<Progressbar
					progress={yesPercentage}
					animate
					precision={0}
					tweenDuration={800}
					easing={sineOut}
					color="emerald"
					size="h-2.5"
					class="mb-3"
				/>
			</div>
			{#if outcome?.closed && winningAmount() !== null}
				<p class="mt-6 text-sm font-medium text-emerald-600">
					Winning payout: ${(winningAmount() ?? 0).toLocaleString()}
				</p>
			{/if}
			{#if !outcome?.closed}
				<!-- Bet Amount Input -->
				<div class="mt-4 w-full">
					<div class="flex items-center justify-center gap-2 mb-3">
						<span class="text-sm text-gray-500">Bet Amount:</span>
						<div class="relative w-32">
							<Input
								type="number"
								bind:value={betAmount}
								min="1"
								step="10"
								class="pr-12 text-center"
							/>
							<span class="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-amber-500 font-bold">
								BTCD
							</span>
						</div>
					</div>
					<div class="flex gap-2 justify-center mb-4">
						{#each [50, 100, 500, 1000] as preset}
							<button
								class="px-2 py-1 text-xs rounded bg-gray-100 hover:bg-amber-100 dark:bg-gray-700 dark:hover:bg-amber-900 transition-colors"
								onclick={() => (betAmount = preset)}
							>
								{preset}
							</button>
						{/each}
					</div>
				</div>

				<div class="mt-2 flex gap-4">
					<div class="flex flex-col items-center">
						<Button
							class="cursor-pointer"
							outline
							color="green"
							size="md"
							onclick={() => emitVote('yes')}
						>
							Yes {yesPercentage}¢
						</Button>
						<span class="text-xs text-gray-400 mt-1">
							Win: {potentialWinYes()} BTCD
						</span>
					</div>
					<div class="flex flex-col items-center">
						<Button
							class="cursor-pointer"
							outline
							color="red"
							size="md"
							onclick={() => emitVote('no')}
						>
							No {noPercentage}¢
						</Button>
						<span class="text-xs text-gray-400 mt-1">
							Win: {potentialWinNo()} BTCD
						</span>
					</div>
				</div>
			{/if}
		</div>
	</Card>
{/if}

