import fs from 'fs';
import path from 'path';
import type { Bet, UserBalance } from '../types/betting';

const BALANCES_PATH = path.resolve('src/lib/data/user_balances.json');
const BETS_PATH = path.resolve('src/lib/data/bets.json');

const DEFAULT_BALANCE = 10000; // Starting BTCD Play tokens

export class BettingService {
    /**
     * Get or create user balance
     */
    static getUserBalance(userId: string): UserBalance {
        const data = this.loadBalances();
        if (!data.users[userId]) {
            data.users[userId] = {
                balance: DEFAULT_BALANCE,
                totalWagered: 0,
                totalWon: 0,
                bets: []
            };
            this.saveBalances(data);
        }
        return data.users[userId];
    }

    /**
     * Place a bet on a market
     */
    static placeBet(
        userId: string,
        marketId: string,
        type: 'yes' | 'no',
        amount: number,
        odds: number
    ): { success: boolean; error?: string; bet?: Bet } {
        // Validate amount
        if (amount <= 0) {
            return { success: false, error: 'Bet amount must be greater than 0' };
        }

        // Check balance
        const userBalance = this.getUserBalance(userId);
        if (userBalance.balance < amount) {
            return { success: false, error: 'Insufficient BTCD Play tokens' };
        }

        // Create bet
        const bet: Bet = {
            id: `bet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            marketId,
            userId,
            type,
            amount,
            odds,
            placedAt: new Date().toISOString(),
            settled: false
        };

        // Update balance
        const balances = this.loadBalances();
        balances.users[userId].balance -= amount;
        balances.users[userId].totalWagered += amount;
        balances.users[userId].bets.push(bet.id);
        this.saveBalances(balances);

        // Save bet
        const betsData = this.loadBets();
        betsData.bets.push(bet);
        this.saveBets(betsData);

        return { success: true, bet };
    }

    /**
     * Settle bets for a market
     */
    static settleBets(marketId: string, winningType: 'yes' | 'no'): void {
        const betsData = this.loadBets();
        const balances = this.loadBalances();

        for (const bet of betsData.bets) {
            if (bet.marketId === marketId && !bet.settled) {
                bet.settled = true;
                bet.won = bet.type === winningType;

                if (bet.won) {
                    const payout = bet.amount * bet.odds;
                    bet.payout = payout;

                    // Credit winnings
                    if (balances.users[bet.userId]) {
                        balances.users[bet.userId].balance += payout;
                        balances.users[bet.userId].totalWon += payout;
                    }
                } else {
                    bet.payout = 0;
                }
            }
        }

        this.saveBets(betsData);
        this.saveBalances(balances);
    }

    /**
     * Get user's bets
     */
    static getUserBets(userId: string): Bet[] {
        const betsData = this.loadBets();
        return betsData.bets.filter((bet) => bet.userId === userId);
    }

    /**
     * Get bets for a market
     */
    static getMarketBets(marketId: string): Bet[] {
        const betsData = this.loadBets();
        return betsData.bets.filter((bet) => bet.marketId === marketId);
    }

    private static loadBalances(): { anonymous_default_balance: number; users: Record<string, UserBalance> } {
        try {
            if (!fs.existsSync(BALANCES_PATH)) {
                return { anonymous_default_balance: DEFAULT_BALANCE, users: {} };
            }
            const raw = fs.readFileSync(BALANCES_PATH, 'utf-8') || '{}';
            return JSON.parse(raw);
        } catch {
            return { anonymous_default_balance: DEFAULT_BALANCE, users: {} };
        }
    }

    private static saveBalances(data: { anonymous_default_balance: number; users: Record<string, UserBalance> }): void {
        fs.writeFileSync(BALANCES_PATH, JSON.stringify(data, null, 2));
    }

    private static loadBets(): { bets: Bet[] } {
        try {
            if (!fs.existsSync(BETS_PATH)) {
                return { bets: [] };
            }
            const raw = fs.readFileSync(BETS_PATH, 'utf-8') || '{}';
            return JSON.parse(raw);
        } catch {
            return { bets: [] };
        }
    }

    private static saveBets(data: { bets: Bet[] }): void {
        fs.writeFileSync(BETS_PATH, JSON.stringify(data, null, 2));
    }
}
