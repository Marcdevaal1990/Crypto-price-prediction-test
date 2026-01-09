export interface Bet {
    id: string;
    marketId: string;
    userId: string;
    type: 'yes' | 'no';
    amount: number;
    odds: number;
    placedAt: string;
    settled: boolean;
    won?: boolean;
    payout?: number;
}

export interface UserBalance {
    balance: number;
    totalWagered: number;
    totalWon: number;
    bets: string[]; // bet IDs
}
