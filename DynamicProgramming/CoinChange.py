class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        INF = amount + 1  # any real count is at most amount, so this marks "unreachable"
        dp = [0] + [INF] * amount  # dp[a] = fewest coins that make amount a

        for a in range(1, amount + 1):
            for c in coins:
                if c <= a:
                    dp[a] = min(dp[a], dp[a - c] + 1)

        return dp[amount] if dp[amount] != INF else -1