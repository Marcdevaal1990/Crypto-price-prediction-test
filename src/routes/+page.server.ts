import { COINGECKO_API_KEY } from '$env/static/private';
import { CoinGecko } from '../providers/CoinGecko';
import { PredictionMarketService } from '$lib/services/PredictionMarketService';
import { OddsService } from '$lib/services/OddsService';
import { BettingService } from '$lib/services/BettingService';
import type { PageServerLoad, Actions } from './$types';
import type { CoinMarket } from '$lib/types/coinMarket';

// In-memory cache to avoid rate limiting
let cachedCoinMarkets: CoinMarket[] = [];
let cachedAvailableCoins: Array<{ id: string; name: string; symbol: string; image: string; current_price: number }> = [];
let lastFetchTime = 0;
const CACHE_DURATION = 60 * 1000; // 1 minute cache

export const load: PageServerLoad = async ({ cookies }) => {
	const cg = new CoinGecko(COINGECKO_API_KEY);
	const now = Date.now();

	// Only fetch from CoinGecko if cache is expired
	if (now - lastFetchTime > CACHE_DURATION || cachedCoinMarkets.length === 0) {
		try {
			cachedCoinMarkets = await cg.getCoins('usd', { ids: '', per_page: 50, page: 1 });
			cachedAvailableCoins = cachedCoinMarkets.map((c) => ({
				id: c.id,
				name: c.name,
				symbol: c.symbol,
				image: c.image,
				current_price: c.current_price
			}));
			lastFetchTime = now;
		} catch (error) {
			console.error('CoinGecko API error:', error);
			// Use cached data if available, otherwise return empty
		}
	}

	const markets = cachedCoinMarkets.length > 0
		? PredictionMarketService.generateMarkets(cachedCoinMarkets)
		: [];

	// Evaluate outcomes without hitting API (use cached market data)
	let marketOutcomes: Array<{ coinId: string; closed: boolean; outcome: 'yes' | 'no' | null }> = [];
	try {
		marketOutcomes = await PredictionMarketService.evaluateMarketOutcomes(cg);
	} catch {
		// If rate limited, just return empty outcomes
		marketOutcomes = markets.map((m) => ({ coinId: m.coinId, closed: false, outcome: null }));
	}

	// Get or create anonymous user ID
	let userId = cookies.get('btcd_user_id');
	if (!userId) {
		userId = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		cookies.set('btcd_user_id', userId, { path: '/', maxAge: 60 * 60 * 24 * 365 });
	}

	// Get user balance
	const userBalance = BettingService.getUserBalance(userId);

	// Skip on-chain tokens for now to reduce API calls
	const onChainTokens: Array<{ address: string; price: number; image: string; name: string; symbol: string; safe: boolean } | null> = [];

	return {
		result: {
			markets,
			marketOutcomes,
			onChainTokens: onChainTokens.filter(Boolean),
			userBalance: userBalance.balance,
			userId,
			availableCoins: cachedAvailableCoins
		}
	};
};

export const actions: Actions = {
	vote: async ({ request, cookies }) => {
		const formData = await request.formData();
		const coinId = formData.get('coinId') as string;
		const type = formData.get('type') as 'yes' | 'no';
		const amount = parseInt(formData.get('amount') as string) || 100;

		// Get user ID
		const userId = cookies.get('btcd_user_id');
		if (!userId) {
			return { success: false, error: 'No user session' };
		}

		// Record the odds click
		OddsService.recordClick(coinId, type);

		// Get current odds for the bet
		const odds = OddsService.getOdds(coinId);
		const betOdds = type === 'yes' ? (odds?.oddsYes || 2) : (odds?.oddsNo || 2);

		// Place the bet
		const result = BettingService.placeBet(userId, coinId, type, amount, betOdds);

		if (!result.success) {
			return { success: false, error: result.error };
		}

		return { success: true, bet: result.bet };
	},

	createMarket: async ({ request, cookies }) => {
		const formData = await request.formData();
		const coinId = formData.get('coinId') as string;
		const targetPrice = parseFloat(formData.get('targetPrice') as string);
		const endDate = formData.get('endDate') as string;

		if (!coinId || !targetPrice || !endDate) {
			return { success: false, error: 'Missing required fields' };
		}

		// Create the market
		const result = PredictionMarketService.createMarket(coinId, targetPrice, endDate);

		return result;
	}
};

