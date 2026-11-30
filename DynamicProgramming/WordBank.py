class Solution:
    def wordBreak(self, s: str, wordDict: list[str]) -> bool:
        words = set(wordDict)  # O(1) lookup
        n = len(s)
        dp = [False] * (n + 1)
        dp[0] = True  # empty prefix can always be segmented

        for i in range(1, n + 1):
            for j in range(i):
                if dp[j] and s[j:i] in words:
                    dp[i] = True
                    break

        return dp[n]