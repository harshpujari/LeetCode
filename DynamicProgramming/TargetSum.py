class Solution:
    def findTargetSumWays(self, nums: list[int], target: int) -> int:
        total = sum(nums)
        # Parity and range checks: P - N = target and P + N = total must have an integer solution
        if abs(target) > total or (total + target) % 2:
            return 0

        P = (total + target) // 2  # sum of the numbers that get '+'
        dp = [0] * (P + 1)
        dp[0] = 1  # one way to reach sum 0: pick nothing

        for num in nums:
            # Iterate downward so each number is used at most once
            for s in range(P, num - 1, -1):
                dp[s] += dp[s - num]

        return dp[P]