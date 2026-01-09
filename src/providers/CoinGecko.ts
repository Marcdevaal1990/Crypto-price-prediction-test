import axios from 'axios';
import type { CoinMarket } from '../lib/types/coinMarket';

export class CoinGecko {
	private apiKey: string;
	// Use free API endpoint (no API key required, but rate limited)
	private baseUrl = 'https://api.coingecko.com/api/v3/';
	private headers: Record<string, string> = {};

	constructor(apiKey?: string) {
		this.apiKey = apiKey || '';
		// Only add demo header if API key is provided
		if (this.apiKey) {
			this.headers = { 'x-cg-demo-api-key': this.apiKey };
		}
	}

	async getCoins(
		vs_currency: string,
		options?: {
			ids?: string;
			order?: string;
			per_page?: number;
			page?: number;
			sparkline?: boolean;
			price_change_percentage?: string;
		}
	): Promise<CoinMarket[]> {
		const url = `${this.baseUrl}coins/markets`;
		const params = { vs_currency, ...options };
		const response = await axios.get<CoinMarket[]>(url, { headers: this.headers, params });
		return response.data;
	}

	async getCoinById(id: string, vs_currency: string = 'usd'): Promise<number> {
		const url = `${this.baseUrl}coins/${id}`;
		const params = {
			localization: false,
			tickers: false,
			market_data: true,
			community_data: false,
			developer_data: false,
			sparkline: false
		};
		const response = await axios.get(url, { headers: this.headers, params });
		const data = response.data;
		return data.market_data?.current_price?.[vs_currency] ?? 0;
	}

	/**
	 * Get historical price at a specific date for settlement
	 * @param id Coin ID (e.g., 'bitcoin')
	 * @param date Date string in format 'dd-mm-yyyy'
	 * @param vs_currency Currency to get price in (default: 'usd')
	 */
	async getHistoricalPrice(id: string, date: string, vs_currency: string = 'usd'): Promise<number> {
		const url = `${this.baseUrl}coins/${id}/history`;
		const params = { date, localization: false };
		try {
			const response = await axios.get(url, { headers: this.headers, params });
			return response.data?.market_data?.current_price?.[vs_currency] ?? 0;
		} catch {
			// Fallback to current price if historical not available
			return this.getCoinById(id, vs_currency);
		}
	}

	/**
	 * Search for coins by query
	 */
	async searchCoins(query: string): Promise<Array<{ id: string; name: string; symbol: string; thumb: string }>> {
		const url = `${this.baseUrl}search`;
		const params = { query };
		const response = await axios.get(url, { headers: this.headers, params });
		return response.data?.coins ?? [];
	}

	async getTokenInfoByTokenAddress(contract_address: string): Promise<boolean> {
		const url = `${this.baseUrl}onchain/networks/eth/tokens/${contract_address}/info`;
		const response = await axios.get(url, { headers: this.headers });
		const data = response.data?.data?.attributes;
		const safe = !data?.is_honeypot && !data?.freeze_authority;
		return safe;
	}

	async getTokenDataByTokenAddress(
		contract_address: string
	): Promise<{ name: string; symbol: string; image: string; price: number }> {
		const url = `${this.baseUrl}onchain/networks/eth/tokens/${contract_address}`;
		const response = await axios.get(url, { headers: this.headers });
		const data = response.data?.data?.attributes;
		return {
			name: data?.name ?? '',
			symbol: data?.symbol ?? '',
			image: data?.image_url ?? '',
			price: parseFloat(data?.price_usd ?? '0')
		};
	}
}

